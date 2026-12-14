import {
  COMPONENTS,
  DEFAULT_RULES,
  isSoldierType,
  normalizeDeckItem,
  normalizeRailItem,
  normalizeRamItem
} from '../config/rules.ts';
import {
  DEFAULT_TACTICAL_WEIGHTS,
  evalTacticalNetFast,
  soldierToTacticalRole,
  type TacticalNetWeights
} from './tacticalNet.ts';
import type {
  RaftBuild,
  RaftCyclePhase,
  RailEdge,
  RulesConfig,
  SimEvent,
  SimProjectile,
  SimRaftState,
  SimRail,
  SimResult,
  SimSnapshot,
  SimSoldier,
  SimStructure,
  Team
} from './types.ts';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function hypot(dx: number, dy: number): number {
  return Math.sqrt(dx * dx + dy * dy);
}

export class RaftSimulation {
  rules: RulesConfig;
  tick = 0;
  time = 0;
  phase: RaftCyclePhase = 'approach';
  collisionCount = 0;
  status: 'running' | 'team0' | 'team1' | 'draw' = 'running';
  winner: 'team0' | 'team1' | 'draw' | null = null;
  reason: string | null = null;

  rafts: [SimRaftState, SimRaftState];
  soldiers: SimSoldier[] = [];
  structures: SimStructure[] = [];
  rails: SimRail[] = [];
  projectiles: SimProjectile[] = [];
  events: SimEvent[] = [];
  overboardCount: [number, number] = [0, 0];

  private nextId = 1;
  private recordVisuals: boolean;
  private tacticalWeights: [TacticalNetWeights | null, TacticalNetWeights | null];

  constructor(
    build0: RaftBuild,
    build1: RaftBuild,
    opts: {
      recordVisuals?: boolean;
      rules?: Partial<RulesConfig>;
      tacticalWeights?: [TacticalNetWeights | null, TacticalNetWeights | null] | TacticalNetWeights | null;
    } = {}
  ) {
    this.rules = opts.rules ? { ...DEFAULT_RULES, ...opts.rules } : DEFAULT_RULES;
    this.recordVisuals = opts.recordVisuals !== false;
    if (opts.tacticalWeights === undefined) {
      this.tacticalWeights = [DEFAULT_TACTICAL_WEIGHTS, DEFAULT_TACTICAL_WEIGHTS];
    } else if (Array.isArray(opts.tacticalWeights)) {
      this.tacticalWeights = opts.tacticalWeights;
    } else if (opts.tacticalWeights) {
      this.tacticalWeights = [opts.tacticalWeights, opts.tacticalWeights];
    } else {
      this.tacticalWeights = [null, null];
    }

    const prow0 = this.rules.contactY + this.rules.maxHalfGap;
    const prow1 = this.rules.contactY - this.rules.maxHalfGap;
    const ram0 = normalizeRamItem(build0?.ram);
    const ram1 = normalizeRamItem(build1?.ram);

    this.rafts = [
      {
        team: 0,
        prowY: prow0,
        sternY: prow0 + this.rules.rows,
        vy: 0,
        ramCol: ram0 && ram0.col >= 0 && ram0.col < this.rules.cols ? ram0.col : null,
        shakeTimer: 0
      },
      {
        team: 1,
        prowY: prow1,
        sternY: prow1 - this.rules.rows,
        vy: 0,
        ramCol: ram1 && ram1.col >= 0 && ram1.col < this.rules.cols ? ram1.col : null,
        shakeTimer: 0
      }
    ];

    this._spawnTeam(0, build0);
    this._spawnTeam(1, build1);
  }

  private _localToWorld(team: Team, localX: number, localY: number): { x: number; y: number } {
    const r = this.rafts[team];
    const x = this.rules.deckLeft + localX;
    const y = team === 0 ? r.prowY + localY : r.prowY - localY;
    return { x, y };
  }

  private _spawnTeam(team: Team, build: RaftBuild): void {
    const rawDeck = Array.isArray(build?.deck) ? build.deck : [];
    const seenDeck = new Set<string>();
    const forwardY = team === 0 ? -1 : 1;

    rawDeck.forEach((raw, idx) => {
      const it = normalizeDeckItem(raw);
      if (!it) return;
      if (it.col < 0 || it.col >= this.rules.cols || it.row < 0 || it.row >= this.rules.rows) return;
      const key = `${it.col},${it.row}`;
      if (seenDeck.has(key)) return;
      seenDeck.add(key);

      const localX = it.col + 0.5;
      const localY = it.row + 0.5;
      const pos = this._localToWorld(team, localX, localY);
      const spec = COMPONENTS[it.type];

      if (it.type === 'cabin' || it.type === 'barricade') {
        this.structures.push({
          id: this.nextId++,
          team,
          type: it.type,
          col: it.col,
          row: it.row,
          localX,
          localY,
          x: pos.x,
          y: pos.y,
          hp: spec.hp,
          maxHp: spec.hp,
          alive: true,
          hitFlash: 0
        });
      } else if (isSoldierType(it.type)) {
        this.soldiers.push({
          id: this.nextId++,
          spawnIndex: idx,
          team,
          type: it.type,
          x: pos.x,
          y: pos.y,
          vx: 0,
          vy: 0,
          facingX: 0,
          facingY: forwardY,
          anchorLocalX: localX,
          anchorLocalY: localY,
          supportRaft: team,
          hp: spec.hp,
          maxHp: spec.hp,
          mass: spec.mass,
          radius: spec.radius,
          atkCd: 0.35 + (it.row * 0.08),
          chargeCd: 0.2,
          chargingTimer: 0,
          chargeDirX: 0,
          chargeDirY: forwardY,
          vaultCd: 0,
          vaultTimer: 0,
          vaultDuration: 0.46,
          vaultStartX: pos.x,
          vaultStartY: pos.y,
          vaultTargetX: pos.x,
          vaultTargetY: pos.y,
          landRecovery: 0,
          state: 'active',
          fallTimer: 0,
          hitFlash: 0,
          attackFlash: 0,
          blockFlash: 0,
          panicTimer: 0
        });
      }
    });

    const rawRails = Array.isArray(build?.rails) ? build.rails : [];
    const seenRails = new Set<string>();
    for (const raw of rawRails) {
      const rl = normalizeRailItem(raw);
      if (!rl) continue;
      const maxIdx = rl.edge === 'rear' ? this.rules.cols - 1 : this.rules.rows - 1;
      if (rl.index < 0 || rl.index > maxIdx) continue;
      const key = `${rl.edge}:${rl.index}`;
      if (seenRails.has(key)) continue;
      seenRails.add(key);

      this.rails.push({
        id: this.nextId++,
        team,
        edge: rl.edge,
        index: rl.index,
        hp: COMPONENTS.rail.hp,
        maxHp: COMPONENTS.rail.hp,
        alive: true,
        hitFlash: 0
      });
    }
  }

  private _computeCycleState(t: number): { phase: RaftCyclePhase; halfGap: number } {
    const { approachDuration, contactDuration, retreatDuration, maxHalfGap } = this.rules;
    const cycle = approachDuration + contactDuration + retreatDuration;
    const ct = t % cycle;
    if (ct < approachDuration) {
      const u = ct / approachDuration;
      // Accelerating approach into dramatic collision!
      return { phase: 'approach', halfGap: maxHalfGap * (1 - u * u) };
    }
    if (ct < approachDuration + contactDuration) {
      return { phase: 'contact', halfGap: 0 };
    }
    const u = (ct - approachDuration - contactDuration) / retreatDuration;
    const ease = 3 * u * u - 2 * u * u * u;
    return { phase: 'retreat', halfGap: maxHalfGap * ease };
  }

  private _findIntactRail(team: Team, edge: RailEdge, index: number): SimRail | undefined {
    return this.rails.find((r) => r.alive && r.team === team && r.edge === edge && r.index === index);
  }

  private _emit(ev: SimEvent): void {
    if (this.recordVisuals) this.events.push(ev);
  }

  private _resolveRaftCollision(
    pendingStructDmg: Map<number, number>,
    impulseX: Map<number, number>,
    impulseY: Map<number, number>
  ): void {
    this.collisionCount++;
    this.rafts[0].shakeTimer = 0.35;
    this.rafts[1].shakeTimer = 0.35;

    // 1. Structural shock damage to both Cabins (amplified by Ram, softened by opposing prow Barricade)
    for (const attackerTeam of [0, 1] as const) {
      const defenderTeam: Team = attackerTeam === 0 ? 1 : 0;
      const attackerRaft = this.rafts[attackerTeam];
      const defCabin = this.structures.find((s) => s.alive && s.team === defenderTeam && s.type === 'cabin');
      let cabinShock = this.rules.baseCollisionDamage;

      if (attackerRaft.ramCol !== null) {
        cabinShock += this.rules.ramBonusDamage;
        // Check if defender has a Barricade on the prow right in front of the Ram
        const prowWall = this.structures.find(
          (s) =>
            s.alive &&
            s.team === defenderTeam &&
            s.type === 'barricade' &&
            s.row === 0 &&
            s.col === attackerRaft.ramCol
        );
        if (prowWall) {
          pendingStructDmg.set(
            prowWall.id,
            (pendingStructDmg.get(prowWall.id) || 0) + this.rules.ramBarricadeDamage
          );
          cabinShock = Math.max(this.rules.baseCollisionDamage, cabinShock - this.rules.ramBarricadeMitigation);
        }

        // Local Ram knockback shockwave blasting enemy soldiers away from the Ram point!
        const ramX = this.rules.deckLeft + attackerRaft.ramCol + 0.5;
        const ramY = this.rules.contactY;
        const pushDirY = defenderTeam === 0 ? 1 : -1;
        for (const s of this.soldiers) {
          if (s.state !== 'active' || s.team !== defenderTeam) continue;
          const dx = s.x - ramX;
          const dy = s.y - ramY;
          const dist = hypot(dx, dy);
          if (dist < this.rules.ramShockRadius) {
            const falloff = 1 - dist / this.rules.ramShockRadius;
            const nx = dist > 0.05 ? dx / dist : 0;
            const ny = dist > 0.05 ? dy / dist : pushDirY;
            // Bias slightly toward lateral & backward blast so units fly toward unrailed sides/rear!
            const bx = nx * 0.7;
            const by = ny * 0.75 + pushDirY * 0.35;
            const bLen = hypot(bx, by) || 1;
            const mag = (this.rules.ramShockImpulse * (0.45 + 0.55 * falloff)) / s.mass;
            impulseX.set(s.id, (impulseX.get(s.id) || 0) + (bx / bLen) * mag);
            impulseY.set(s.id, (impulseY.get(s.id) || 0) + (by / bLen) * mag);
            s.panicTimer = Math.max(s.panicTimer, 0.55);
          }
        }
      }

      if (defCabin) {
        pendingStructDmg.set(defCabin.id, (pendingStructDmg.get(defCabin.id) || 0) + cabinShock);
        this._emit({ type: 'cabin_hit', team: defenderTeam, x: defCabin.x, y: defCabin.y, intensity: cabinShock });
      }
    }

    // 2. Shadow Ninja collision vault: convert collision inertia into an acrobatic leap over front walls!
    for (const s of this.soldiers) {
      if (s.state !== 'active' || s.type !== 'ninja' || s.supportRaft !== s.team) continue;
      if (s.vaultCd > 0 || s.vaultTimer > 0) continue;
      const spec = COMPONENTS.ninja;
      const forwardY = s.team === 0 ? -1 : 1;
      const enemyTeam: Team = s.team === 0 ? 1 : 0;
      const enemyRaft = this.rafts[enemyTeam];
      const dist = spec.vaultDistance ?? 2.25;
      const rawTargetY = s.y + forwardY * dist;
      // Keep landing safely inside the rival deck (never vaulting past stern or straight behind Row-3 Cabin)
      const clampedY =
        enemyTeam === 1
          ? clamp(rawTargetY, enemyRaft.sternY + 0.95, this.rules.contactY - 0.35)
          : clamp(rawTargetY, this.rules.contactY + 0.35, enemyRaft.sternY - 0.95);
      const clampedX = clamp(s.x, this.rules.deckLeft + 0.35, this.rules.deckRight - 0.35);

      s.vaultDuration = 0.46;
      s.vaultTimer = 0.46;
      s.vaultCd = 5.0;
      s.vaultStartX = s.x;
      s.vaultStartY = s.y;
      s.vaultTargetX = clampedX;
      s.vaultTargetY = clampedY;
      s.vx = 0;
      s.vy = 0;
      s.facingX = 0;
      s.facingY = forwardY;
      this._emit({ type: 'ninja_vault', team: s.team, x: s.x, y: s.y });
    }

    // 3. Inertial collision jolt to all grounded active soldiers standing on a raft
    for (const s of this.soldiers) {
      if (s.state !== 'active' || s.supportRaft === null || s.vaultTimer > 0) continue;
      // Raft stops suddenly while moving toward contactY -> inertia jolts passengers toward contactY!
      const joltDir = s.supportRaft === 0 ? -1 : 1;
      const mag = this.rules.collisionJolt / s.mass;
      impulseY.set(s.id, (impulseY.get(s.id) || 0) + joltDir * mag);
      if (mag > 1.8) s.panicTimer = Math.max(s.panicTimer, 0.35);
    }

    this._emit({
      type: 'raft_collision',
      x: this.rules.arenaWidth * 0.5,
      y: this.rules.contactY,
      ramHit: this.rafts[0].ramCol !== null || this.rafts[1].ramCol !== null
    });
  }

  private _isNearOpenEdge(s: SimSoldier): number {
    if (s.supportRaft === null) return 1;
    const team = s.supportRaft;
    const raft = this.rafts[team];
    const localRow = clamp(
      Math.floor(team === 0 ? s.y - raft.prowY : raft.prowY - s.y),
      0,
      this.rules.rows - 1
    );
    const localCol = clamp(Math.floor(s.x - this.rules.deckLeft), 0, this.rules.cols - 1);
    const edgeMargin = 0.85;
    if (s.x - this.rules.deckLeft < edgeMargin && !this._findIntactRail(team, 'left', localRow)) return 1;
    if (this.rules.deckRight - s.x < edgeMargin && !this._findIntactRail(team, 'right', localRow)) return 1;
    const distStern = team === 0 ? raft.sternY - s.y : s.y - raft.sternY;
    if (distStern < edgeMargin && !this._findIntactRail(team, 'rear', localCol)) return 1;
    return 0;
  }

  private _chooseBestTarget(
    attacker: SimSoldier,
    isRanged: boolean
  ): { kind: 'soldier' | 'structure'; id: number; x: number; y: number; dist: number; radius: number } | null {
    const enemyTeam: Team = attacker.team === 0 ? 1 : 0;
    const spec = COMPONENTS[attacker.type];
    const maxRange = isRanged ? spec.range : 16;

    interface TargetCand {
      kind: 'soldier' | 'structure';
      id: number;
      x: number;
      y: number;
      dist: number;
      radius: number;
      hp: number;
      maxHp: number;
      onHomeRaft: boolean;
      nearOpenEdge: number;
      structType?: 'cabin' | 'barricade';
    }

    const tieBreak = (a: TargetCand, b: TargetCand): number => {
      if (Math.abs(a.dist - b.dist) > 1e-6) return a.dist - b.dist;
      const da = Math.abs(a.x - attacker.x);
      const db = Math.abs(b.x - attacker.x);
      if (Math.abs(da - db) > 1e-6) return da - db;
      return a.x - b.x;
    };

    const byLowestHp = (a: TargetCand, b: TargetCand): number => {
      if (Math.abs(a.hp - b.hp) > 1e-6) return a.hp - b.hp;
      return tieBreak(a, b);
    };

    const byClosest = (a: TargetCand, b: TargetCand): number => {
      if (Math.abs(a.dist - b.dist) > 1e-6) return a.dist - b.dist;
      if (Math.abs(a.hp - b.hp) > 1e-6) return a.hp - b.hp;
      return tieBreak(a, b);
    };

    const enemySoldiers: TargetCand[] = [];
    for (const e of this.soldiers) {
      if (e.state !== 'active' || e.team !== enemyTeam || e.vaultTimer > 0) continue;
      const dist = hypot(e.x - attacker.x, e.y - attacker.y);
      if (dist > maxRange) continue;
      // Melee units only engage enemies on their own raft, or any enemy while rafts are in contact
      if (!isRanged && this.phase !== 'contact' && e.supportRaft !== attacker.supportRaft) continue;
      enemySoldiers.push({
        kind: 'soldier',
        id: e.id,
        x: e.x,
        y: e.y,
        dist,
        radius: e.radius,
        hp: e.hp,
        maxHp: e.maxHp,
        onHomeRaft: e.supportRaft === attacker.team,
        nearOpenEdge: this._isNearOpenEdge(e)
      });
    }

    const enemyStructs: TargetCand[] = [];
    for (const st of this.structures) {
      if (!st.alive || st.team !== enemyTeam) continue;
      const dist = hypot(st.x - attacker.x, st.y - attacker.y);
      if (dist > maxRange) continue;
      if (!isRanged && this.phase !== 'contact' && st.team !== attacker.supportRaft) continue;
      enemyStructs.push({
        kind: 'structure',
        id: st.id,
        x: st.x,
        y: st.y,
        dist,
        radius: COMPONENTS[st.type].radius,
        hp: st.hp,
        maxHp: st.maxHp,
        onHomeRaft: false,
        nearOpenEdge: 0,
        structType: st.type
      });
    }

    const cabin = enemyStructs.find((s) => s.structType === 'cabin') ?? null;
    const barricades = enemyStructs.filter((s) => s.structType === 'barricade').sort(byClosest);

    // Optional Hybrid Neural Network Tactical Scorer (strictly blind to enemy unit types & respects all Wall/Reach guardrails!)
    const teamNet = this.tacticalWeights[attacker.team];
    if (teamNet) {
      const role = soldierToTacticalRole(attacker.type);
      const weights = teamNet[role];
      const splash = spec.splashRadius ?? 1.25;
      const splashSq = splash * splash;
      const invMaxRange = 1 / Math.max(1, maxRange);

      const pickByNet = (pool: TargetCand[]): TargetCand | null => {
        if (pool.length === 0) return null;
        if (pool.length === 1) return pool[0];
        let best = pool[0];
        let bestScore = -Infinity;
        for (let i = 0; i < pool.length; i++) {
          const c = pool[i];
          let neighbors = 0;
          const cx = c.x;
          const cy = c.y;
          for (let j = 0; j < enemySoldiers.length; j++) {
            const o = enemySoldiers[j];
            const dx = o.x - cx;
            const dy = o.y - cy;
            if (dx * dx + dy * dy <= splashSq) neighbors++;
          }
          const dNorm = c.dist * invMaxRange;
          const absHp = c.hp * 0.005;
          const clNorm = neighbors * 0.25;
          const score = evalTacticalNetFast(
            weights,
            dNorm < 1 ? dNorm : 1,
            c.hp / (c.maxHp > 1 ? c.maxHp : 1),
            absHp < 1.5 ? absHp : 1.5,
            c.onHomeRaft ? 1 : 0,
            c.nearOpenEdge,
            clNorm < 1 ? clNorm : 1,
            c.structType === 'cabin' ? 1 : 0
          );
          if (score > bestScore + 1e-6 || (Math.abs(score - bestScore) <= 1e-6 && tieBreak(c, best) < 0)) {
            bestScore = score;
            best = c;
          }
        }
        return best;
      };

      if (attacker.type === 'archer' || attacker.type === 'cannon') {
        // Hard Wall Restriction: never bypass Barricades; only score clear-LOS enemy soldiers!
        const clearSoldiers = enemySoldiers.filter(
          (e) => !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, e.x, e.y)
        );
        if (clearSoldiers.length > 0) return pickByNet(clearSoldiers);
        if (cabin && !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, cabin.x, cabin.y)) return cabin;
        const clearWall = barricades.find((w) => !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, w.x, w.y));
        return clearWall ?? barricades[0] ?? cabin ?? null;
      }

      if (attacker.type === 'bomber') {
        if (enemySoldiers.length > 0) return pickByNet(enemySoldiers);
        return cabin ?? barricades[0] ?? null;
      }

      // Melee Hard Restrictions:
      // (a) If enemies are already in swing reach, ONLY score enemies in swing reach (protects frontline Shields!)
      const inReach = enemySoldiers.filter((e) => e.dist <= spec.range + e.radius + 0.15);
      if (inReach.length > 0) return pickByNet(inReach);

      // (b) Defend home raft from boarders first (NN picks which boarder to engage!)
      const boarders = enemySoldiers.filter((e) => e.onHomeRaft);
      if (boarders.length > 0) return pickByNet(boarders);

      // (c) If a Barricade is directly blocking in front, MUST hit the Barricade (cannot bypass Walls!)
      const closestSoldier = enemySoldiers.length > 0 ? enemySoldiers.slice().sort(byClosest)[0] : null;
      const blockingWall = barricades.find((w) => w.dist < 1.25) ?? null;
      if (blockingWall && (!closestSoldier || blockingWall.dist <= closestSoldier.dist + 0.25)) {
        return blockingWall;
      }

      // (d) Score enemy soldiers (plus Cabin only if Cabin is closer than the nearest enemy soldier)
      const pool: TargetCand[] = [...enemySoldiers];
      if (cabin && (!closestSoldier || cabin.dist + 0.35 < closestSoldier.dist)) {
        pool.push(cabin);
      }
      if (pool.length > 0) return pickByNet(pool);
      return cabin ?? barricades[0] ?? null;
    }

    // 1. ARCHER — Backline sniper: lowest-HP clear-LOS target (defending home raft first) -> Cabin -> Wall
    if (attacker.type === 'archer') {
      const clearSoldiers = enemySoldiers.filter(
        (e) => !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, e.x, e.y)
      );
      const clearBoarders = clearSoldiers.filter((e) => e.onHomeRaft);
      if (clearBoarders.length > 0) return clearBoarders.sort(byLowestHp)[0];
      if (clearSoldiers.length > 0) return clearSoldiers.sort(byLowestHp)[0];
      if (cabin && !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, cabin.x, cabin.y)) return cabin;
      const clearWall = barricades.find((w) => !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, w.x, w.y));
      return clearWall ?? barricades[0] ?? cabin ?? null;
    }

    // 2. BOMBER — Lobbing AoE blaster (arcs over walls): most crowded cluster (boarders first) -> Cabin -> Wall
    if (attacker.type === 'bomber') {
      const splash = spec.splashRadius ?? 1.25;
      const countCluster = (c: TargetCand): number => {
        let n = 0;
        for (const other of enemySoldiers) {
          if (hypot(other.x - c.x, other.y - c.y) <= splash) n++;
        }
        return n;
      };
      const byCluster = (a: TargetCand, b: TargetCand): number => {
        const ca = countCluster(a);
        const cb = countCluster(b);
        if (cb !== ca) return cb - ca;
        return byClosest(a, b);
      };
      const boarders = enemySoldiers.filter((e) => e.onHomeRaft);
      if (boarders.length > 0) return boarders.sort(byCluster)[0];
      if (enemySoldiers.length > 0) return enemySoldiers.sort(byCluster)[0];
      return cabin ?? barricades[0] ?? null;
    }

    // 3. CANNON — Heavy siege gun: closest clear-LOS boarder -> closest clear-LOS enemy -> Cabin -> Wall
    if (attacker.type === 'cannon') {
      const clearSoldiers = enemySoldiers.filter(
        (e) => !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, e.x, e.y)
      );
      const clearBoarders = clearSoldiers.filter((e) => e.onHomeRaft);
      if (clearBoarders.length > 0) return clearBoarders.sort(byClosest)[0];
      if (clearSoldiers.length > 0) return clearSoldiers.sort(byClosest)[0];
      if (cabin && !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, cabin.x, cabin.y)) return cabin;
      const clearWall = barricades.find((w) => !this._isArrowBlockedByFriendlyOrEnemyWall(attacker, w.x, w.y));
      return clearWall ?? barricades[0] ?? cabin ?? null;
    }

    // 4. MELEE (Swordsman, Shield, Knight, Ninja):
    //    (a) Lowest-HP enemy already in swing reach
    //    (b) Closest boarder on own raft
    //    (c) Directly obstructing Barricade in front
    //    (d) Closest enemy soldier (or Cabin if closer / no soldiers left)
    const inReach = enemySoldiers.filter((e) => e.dist <= spec.range + e.radius + 0.15);
    if (inReach.length > 0) return inReach.sort(byLowestHp)[0];

    const boarders = enemySoldiers.filter((e) => e.onHomeRaft);
    if (boarders.length > 0) return boarders.sort(byClosest)[0];

    const closestSoldier = enemySoldiers.length > 0 ? enemySoldiers.sort(byClosest)[0] : null;
    const blockingWall = barricades.find((w) => w.dist < 1.25) ?? null;
    if (blockingWall && (!closestSoldier || blockingWall.dist <= closestSoldier.dist + 0.25)) {
      return blockingWall;
    }
    if (cabin && (!closestSoldier || cabin.dist + 0.35 < closestSoldier.dist)) {
      return cabin;
    }
    return closestSoldier ?? cabin ?? barricades[0] ?? null;
  }

  private _isArrowBlockedByFriendlyOrEnemyWall(
    shooter: SimSoldier,
    tx: number,
    ty: number
  ): boolean {
    const dx = tx - shooter.x;
    const dy = ty - shooter.y;
    const len = hypot(dx, dy);
    if (len < 0.01) return false;
    const ux = dx / len;
    const uy = dy / len;

    // Avoid firing straight into own Barricade or own Cabin
    for (const st of this.structures) {
      if (!st.alive || st.team !== shooter.team) continue;
      const sx = st.x - shooter.x;
      const sy = st.y - shooter.y;
      const proj = sx * ux + sy * uy;
      if (proj <= 0.1 || proj >= len - 0.25) continue;
      const perp = Math.abs(sx * -uy + sy * ux);
      if (perp < 0.36) return true;
    }
    return false;
  }

  step(): SimSnapshot {
    if (this.status !== 'running') return this.getSnapshot();

    const dt = this.rules.dt;
    this.tick++;
    this.time = Number((this.tick * dt).toFixed(4));
    this.events = [];

    // 1. Update raft kinematics & move supported soldiers/structures with their raft
    const prevPhase = this.phase;
    const prevProw0 = this.rafts[0].prowY;
    const prevProw1 = this.rafts[1].prowY;
    const cyc = this._computeCycleState(this.time);
    this.phase = cyc.phase;

    const newProw0 = this.rules.contactY + cyc.halfGap;
    const newProw1 = this.rules.contactY - cyc.halfGap;
    const dy0 = newProw0 - prevProw0;
    const dy1 = newProw1 - prevProw1;

    this.rafts[0].prowY = newProw0;
    this.rafts[0].sternY = newProw0 + this.rules.rows;
    this.rafts[0].vy = dy0 / dt;
    this.rafts[0].shakeTimer = Math.max(0, this.rafts[0].shakeTimer - dt);

    this.rafts[1].prowY = newProw1;
    this.rafts[1].sternY = newProw1 - this.rules.rows;
    this.rafts[1].vy = dy1 / dt;
    this.rafts[1].shakeTimer = Math.max(0, this.rafts[1].shakeTimer - dt);

    for (const st of this.structures) {
      if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - dt);
      const pos = this._localToWorld(st.team, st.localX, st.localY);
      st.x = pos.x;
      st.y = pos.y;
    }
    for (const rl of this.rails) {
      if (rl.hitFlash > 0) rl.hitFlash = Math.max(0, rl.hitFlash - dt);
    }

    // Carry every active soldier smoothly with its supporting raft
    for (const s of this.soldiers) {
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);
      if (s.attackFlash > 0) s.attackFlash = Math.max(0, s.attackFlash - dt);
      if (s.blockFlash > 0) s.blockFlash = Math.max(0, s.blockFlash - dt);
      if (s.panicTimer > 0) s.panicTimer = Math.max(0, s.panicTimer - dt);

      if (s.state === 'falling') {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.fallTimer -= dt;
        if (s.fallTimer <= 0) {
          s.state = 'dead';
        }
        continue;
      }
      if (s.state !== 'active') continue;

      if (s.vaultTimer > 0) {
        s.vaultTimer = Math.max(0, s.vaultTimer - dt);
        const u = s.vaultDuration > 0 ? 1 - s.vaultTimer / s.vaultDuration : 1;
        s.x = s.vaultStartX + (s.vaultTargetX - s.vaultStartX) * u;
        s.y = s.vaultStartY + (s.vaultTargetY - s.vaultStartY) * u;
        s.vx = 0;
        s.vy = 0;
        if (s.vaultTimer === 0) {
          s.landRecovery = 0.18;
          s.supportRaft = s.y > this.rules.contactY ? 0 : s.y < this.rules.contactY ? 1 : s.team;
        }
        continue;
      }

      if (s.supportRaft === 0) s.y += dy0;
      else if (s.supportRaft === 1) s.y += dy1;

      if (s.atkCd > 0) s.atkCd = Math.max(0, s.atkCd - dt);
      if (s.chargeCd > 0) s.chargeCd = Math.max(0, s.chargeCd - dt);
      if (s.chargingTimer > 0) s.chargingTimer = Math.max(0, s.chargingTimer - dt);
      if (s.vaultCd > 0) s.vaultCd = Math.max(0, s.vaultCd - dt);
      if (s.landRecovery > 0) s.landRecovery = Math.max(0, s.landRecovery - dt);
    }

    // Accumulators for simultaneous symmetric resolution
    const pendingSoldierDmg = new Map<number, number>();
    const pendingStructDmg = new Map<number, number>();
    const pendingRailDmg = new Map<number, number>();
    const pendingPanic = new Map<number, number>();
    const impulseX = new Map<number, number>();
    const impulseY = new Map<number, number>();

    // Trigger Raft Collision on exact approach -> contact transition!
    if (prevPhase === 'approach' && this.phase === 'contact') {
      this._resolveRaftCollision(pendingStructDmg, impulseX, impulseY);
    }

    // On contact -> retreat transition, cleanly assign anyone straddling contactY to their center's raft
    if (prevPhase === 'contact' && this.phase === 'retreat') {
      for (const s of this.soldiers) {
        if (s.state !== 'active' || s.vaultTimer > 0) continue;
        const assigned: Team =
          s.y > this.rules.contactY ? 0 : s.y < this.rules.contactY ? 1 : s.team;
        s.supportRaft = assigned;
        const minSafe = s.radius + 0.04;
        if (assigned === 0 && s.y < this.rafts[0].prowY + minSafe) {
          s.y = this.rafts[0].prowY + minSafe;
        } else if (assigned === 1 && s.y > this.rafts[1].prowY - minSafe) {
          s.y = this.rafts[1].prowY - minSafe;
        }
      }
    }

    // 2. Soldier Steering & Combat Actions (simultaneous read)
    const spawnedProjectiles: SimProjectile[] = [];
    for (const s of this.soldiers) {
      if (s.state !== 'active' || s.vaultTimer > 0 || s.landRecovery > 0) continue;
      const spec = COMPONENTS[s.type];
      const isRanged = spec.category === 'ranged';
      const target = this._chooseBestTarget(s, isRanged);

      // Desired voluntary velocity
      let steerVx = 0;
      let steerVy = 0;

      if (s.chargingTimer > 0) {
        // Knight high-momentum charge sprint!
        steerVx = s.chargeDirX * 4.7;
        steerVy = s.chargeDirY * 4.7;
        s.facingX = s.chargeDirX;
        s.facingY = s.chargeDirY;
      } else if (s.panicTimer > 0) {
        // Tumbling/sliding from heavy knockback or recoil: cannot instantly brake voluntarily!
        steerVx = 0;
        steerVy = 0;
      } else if (isRanged) {
        // Ranged soldiers generally maintain their initial deck position
        if (s.supportRaft === s.team) {
          const anchor = this._localToWorld(s.team, s.anchorLocalX, s.anchorLocalY);
          const adx = anchor.x - s.x;
          const ady = anchor.y - s.y;
          const adist = hypot(adx, ady);
          if (adist > 0.08) {
            const pull = Math.min(spec.moveSpeed, adist * 2.8);
            steerVx = (adx / adist) * pull;
            steerVy = (ady / adist) * pull;
          }
        }
        if (target) {
          const tdx = target.x - s.x;
          const tdy = target.y - s.y;
          const td = hypot(tdx, tdy) || 1;
          s.facingX = tdx / td;
          s.facingY = tdy / td;
        } else {
          s.facingX = 0;
          s.facingY = s.team === 0 ? -1 : 1;
        }
      } else {
        // Melee & Boarding soldiers
        if (target) {
          const tdx = target.x - s.x;
          const tdy = target.y - s.y;
          const td = hypot(tdx, tdy) || 1;
          s.facingX = tdx / td;
          s.facingY = tdy / td;

          // Knight charge initiation!
          if (
            s.type === 'knight' &&
            s.chargeCd <= 0 &&
            td >= 1.25 &&
            td <= 4.4 &&
            (this.phase === 'contact' || target.kind === 'soldier' || s.supportRaft !== s.team)
          ) {
            s.chargingTimer = 0.65;
            s.chargeCd = 3.2;
            s.chargeDirX = tdx / td;
            s.chargeDirY = tdy / td;
            steerVx = s.chargeDirX * 4.7;
            steerVy = s.chargeDirY * 4.7;
            this._emit({ type: 'charge', team: s.team, x: s.x, y: s.y });
          } else if (td > spec.range * 0.85) {
            steerVx = (tdx / td) * spec.moveSpeed;
            steerVy = (tdy / td) * spec.moveSpeed;
          }
        } else if (s.supportRaft === s.team) {
          // Return toward initial deck spot when separated with no boarders
          const anchor = this._localToWorld(s.team, s.anchorLocalX, s.anchorLocalY);
          const adx = anchor.x - s.x;
          const ady = anchor.y - s.y;
          const adist = hypot(adx, ady);
          if (adist > 0.12) {
            const pull = Math.min(spec.moveSpeed * 0.85, adist * 2.5);
            steerVx = (adx / adist) * pull;
            steerVy = (ady / adist) * pull;
          }
          s.facingX = 0;
          s.facingY = s.team === 0 ? -1 : 1;
        }
      }

      // Voluntary steering avoids walking into water (never steers outside safe deck margin!)
      if (s.supportRaft !== null) {
        const margin = s.radius + 0.05;
        const leftSafe = this.rules.deckLeft + margin;
        const rightSafe = this.rules.deckRight - margin;
        const raft = this.rafts[s.supportRaft];
        const minY = s.supportRaft === 0 ? (this.phase === 'contact' ? this.rafts[1].sternY + margin : raft.prowY + margin) : raft.sternY + margin;
        const maxY = s.supportRaft === 1 ? (this.phase === 'contact' ? this.rafts[0].sternY - margin : raft.prowY - margin) : raft.sternY - margin;

        if (s.x <= leftSafe && steerVx < 0) steerVx = 0;
        if (s.x >= rightSafe && steerVx > 0) steerVx = 0;
        if (s.y <= minY && steerVy < 0) steerVy = 0;
        if (s.y >= maxY && steerVy > 0) steerVy = 0;
      }

      // Apply steering force smoothly (preserves external knockback momentum; paused while tumbling!)
      if (s.panicTimer <= 0) {
        const steerRate = s.chargingTimer > 0 ? 11.0 : 6.2;
        const accelX = (steerVx - s.vx) * steerRate * dt;
        const accelY = (steerVy - s.vy) * steerRate * dt;
        const maxVolImpulse = (s.chargingTimer > 0 ? 18 : 9.5) * dt;
        const aMag = hypot(accelX, accelY);
        if (aMag > maxVolImpulse && aMag > 0) {
          impulseX.set(s.id, (impulseX.get(s.id) || 0) + (accelX / aMag) * maxVolImpulse);
          impulseY.set(s.id, (impulseY.get(s.id) || 0) + (accelY / aMag) * maxVolImpulse);
        } else {
          impulseX.set(s.id, (impulseX.get(s.id) || 0) + accelX);
          impulseY.set(s.id, (impulseY.get(s.id) || 0) + accelY);
        }
      }

      // Perform Attack if cooldown ready & target within reach
      if (target && s.atkCd <= 0) {
        if (!isRanged) {
          const reach = spec.range + target.radius - 0.12;
          if (target.dist <= reach) {
            const isChargeImpact = s.type === 'knight' && s.chargingTimer > 0;
            const dmg = isChargeImpact ? (spec.chargeDamage ?? 48) : spec.damage;
            const kb = isChargeImpact ? spec.knockback : spec.knockback * 0.55;
            const dirX = (target.x - s.x) / (target.dist || 1);
            const dirY = (target.y - s.y) / (target.dist || 1);

            s.atkCd = spec.attackInterval;
            s.attackFlash = 0.22;
            if (isChargeImpact) s.chargingTimer = 0;

            if (target.kind === 'soldier') {
              const victim = this.soldiers.find((u) => u.id === target.id);
              if (victim) {
                pendingSoldierDmg.set(victim.id, (pendingSoldierDmg.get(victim.id) || 0) + dmg);
                const push = kb / victim.mass;
                impulseX.set(victim.id, (impulseX.get(victim.id) || 0) + dirX * push);
                impulseY.set(victim.id, (impulseY.get(victim.id) || 0) + dirY * push);
                if (push > 1.8) pendingPanic.set(victim.id, Math.max(pendingPanic.get(victim.id) || 0, 0.45));
              }
            } else {
              pendingStructDmg.set(target.id, (pendingStructDmg.get(target.id) || 0) + dmg);
            }
            this._emit({
              type: isChargeImpact ? 'charge' : 'melee',
              team: s.team,
              x: (s.x + target.x) * 0.5,
              y: (s.y + target.y) * 0.5
            });
          }
        } else {
          // Ranged weapon fire (Archer / Bomber / Cannon)
          const tdx = target.x - s.x;
          const tdy = target.y - s.y;
          const td = hypot(tdx, tdy) || 1;
          const ux = tdx / td;
          const uy = tdy / td;

          if (s.type === 'archer') {
            if (!this._isArrowBlockedByFriendlyOrEnemyWall(s, target.x, target.y)) {
              s.atkCd = spec.attackInterval;
              s.attackFlash = 0.18;
              spawnedProjectiles.push({
                id: this.nextId++,
                team: s.team,
                kind: 'arrow',
                x: s.x + ux * 0.3,
                y: s.y + uy * 0.3,
                vx: ux * 11.2,
                vy: uy * 11.2,
                startX: s.x,
                startY: s.y,
                targetX: target.x,
                targetY: target.y,
                flightTime: 0,
                flightDuration: 1.1,
                damage: spec.damage,
                knockback: spec.knockback,
                splashRadius: 0,
                radius: 0.12,
                alive: true
              });
              if (spec.recoil) {
                impulseX.set(s.id, (impulseX.get(s.id) || 0) - (ux * spec.recoil) / s.mass);
                impulseY.set(s.id, (impulseY.get(s.id) || 0) - (uy * spec.recoil) / s.mass);
              }
              this._emit({ type: 'arrow_fire', team: s.team, x: s.x, y: s.y });
            }
          } else if (s.type === 'bomber') {
            s.atkCd = spec.attackInterval;
            s.attackFlash = 0.24;
            const dur = clamp(0.45 + td * 0.065, 0.5, 0.92);
            spawnedProjectiles.push({
              id: this.nextId++,
              team: s.team,
              kind: 'bomb',
              x: s.x,
              y: s.y,
              vx: tdx / dur,
              vy: tdy / dur,
              startX: s.x,
              startY: s.y,
              targetX: target.x,
              targetY: target.y,
              flightTime: 0,
              flightDuration: dur,
              damage: spec.damage,
              knockback: spec.knockback,
              splashRadius: spec.splashRadius ?? 1.48,
              radius: 0.18,
              alive: true
            });
            if (spec.recoil) {
              impulseX.set(s.id, (impulseX.get(s.id) || 0) - (ux * spec.recoil) / s.mass);
              impulseY.set(s.id, (impulseY.get(s.id) || 0) - (uy * spec.recoil) / s.mass);
            }
          } else if (s.type === 'cannon') {
            if (!this._isArrowBlockedByFriendlyOrEnemyWall(s, target.x, target.y)) {
              s.atkCd = spec.attackInterval;
              s.attackFlash = 0.28;
              spawnedProjectiles.push({
                id: this.nextId++,
                team: s.team,
                kind: 'cannonball',
                x: s.x + ux * 0.36,
                y: s.y + uy * 0.36,
                vx: ux * 9.8,
                vy: uy * 9.8,
                startX: s.x,
                startY: s.y,
                targetX: target.x,
                targetY: target.y,
                flightTime: 0,
                flightDuration: 1.35,
                damage: spec.damage,
                knockback: spec.knockback,
                splashRadius: spec.splashRadius ?? 0.85,
                radius: 0.2,
                alive: true
              });
              // Signature Cannon physical recoil! Put a Rail behind it so it stays aboard!
              const rec = spec.recoil ?? 6.2;
              impulseX.set(s.id, (impulseX.get(s.id) || 0) - (ux * rec) / s.mass);
              impulseY.set(s.id, (impulseY.get(s.id) || 0) - (uy * rec) / s.mass);
              s.panicTimer = Math.max(s.panicTimer, 0.28);
              this._emit({ type: 'cannon_fire', team: s.team, x: s.x, y: s.y });
            }
          }
        }
      }
    }

    for (const [id, dur] of pendingPanic.entries()) {
      const s = this.soldiers.find((u) => u.id === id);
      if (s && s.state === 'active') s.panicTimer = Math.max(s.panicTimer, dur);
    }
    for (const p of spawnedProjectiles) this.projectiles.push(p);

    // 3. Step Projectiles & Resolve Impacts / Explosions
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.flightTime += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.kind === 'bomb') {
        if (p.flightTime >= p.flightDuration) {
          p.alive = false;
          this._explodeBomb(p, pendingSoldierDmg, pendingStructDmg, impulseX, impulseY);
        }
        continue;
      }

      // Direct line projectile (arrow / cannonball)
      if (
        p.flightTime >= p.flightDuration ||
        p.x < -1 ||
        p.x > this.rules.arenaWidth + 1 ||
        p.y < -1 ||
        p.y > this.rules.arenaHeight + 1
      ) {
        p.alive = false;
        continue;
      }

      const enemyTeam: Team = p.team === 0 ? 1 : 0;
      const pSpeed = hypot(p.vx, p.vy) || 1;
      const pux = p.vx / pSpeed;
      const puy = p.vy / pSpeed;

      // Check collision with enemy soldiers first
      let hitSomething = false;
      for (const s of this.soldiers) {
        if (s.state !== 'active' || s.team !== enemyTeam || s.vaultTimer > 0) continue;
        const d = hypot(s.x - p.x, s.y - p.y);
        if (d <= s.radius + p.radius) {
          hitSomething = true;
          p.alive = false;

          let dmg = p.damage;
          let kb = p.knockback;
          if (p.kind === 'arrow' && s.type === 'shield') {
            // Frontal arrow reduction against Shield Bearer
            const dot = -pux * s.facingX + -puy * s.facingY;
            if (dot > -0.15) {
              dmg = Math.round(dmg * (COMPONENTS.shield.frontalArrowMult ?? 0.3));
              kb *= 0.3;
              s.blockFlash = 0.25;
              this._emit({ type: 'shield_block', team: s.team, x: s.x, y: s.y });
            }
          }

          pendingSoldierDmg.set(s.id, (pendingSoldierDmg.get(s.id) || 0) + dmg);
          const push = kb / s.mass;
          impulseX.set(s.id, (impulseX.get(s.id) || 0) + pux * push);
          impulseY.set(s.id, (impulseY.get(s.id) || 0) + puy * push);
          if (push > 1.7) s.panicTimer = Math.max(s.panicTimer, 0.45);

          if (p.kind === 'cannonball') {
            this._cannonSplashPush(p, s.id, impulseX, impulseY);
            this._emit({ type: 'cannon_hit', team: p.team, x: p.x, y: p.y, radius: p.splashRadius });
          }
          break;
        }
      }
      if (hitSomething) continue;

      // Check collision with enemy structures (Barricade & Cabin)
      for (const st of this.structures) {
        if (!st.alive || st.team !== enemyTeam) continue;
        const stRad = COMPONENTS[st.type].radius;
        if (Math.abs(p.x - st.x) <= stRad + p.radius && Math.abs(p.y - st.y) <= stRad + p.radius) {
          p.alive = false;
          pendingStructDmg.set(st.id, (pendingStructDmg.get(st.id) || 0) + p.damage);
          if (st.type === 'cabin') {
            this._emit({ type: 'cabin_hit', team: st.team, x: st.x, y: st.y, intensity: p.damage });
          }
          if (p.kind === 'cannonball') {
            this._cannonSplashPush(p, -1, impulseX, impulseY);
            this._emit({ type: 'cannon_hit', team: p.team, x: p.x, y: p.y, radius: p.splashRadius });
          }
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);

    // 4. Apply accumulated velocity impulses & integrate soldier positions
    const damp = Math.exp(-3.4 * dt);
    for (const s of this.soldiers) {
      if (s.state !== 'active' || s.vaultTimer > 0) continue;
      s.vx = (s.vx + (impulseX.get(s.id) || 0)) * damp;
      s.vy = (s.vy + (impulseY.get(s.id) || 0)) * damp;
      // Clamp extreme velocities for stability
      const spd = hypot(s.vx, s.vy);
      if (spd > 11) {
        s.vx = (s.vx / spd) * 11;
        s.vy = (s.vy / spd) * 11;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      // Update boarding raft seamlessly during contact
      if (this.phase === 'contact') {
        if (s.y > this.rules.contactY) s.supportRaft = 0;
        else if (s.y < this.rules.contactY) s.supportRaft = 1;
      }
    }

    // 5. Pairwise Soldier-Soldier Momentum Transfer & Circle Separation (symmetric accumulators!)
    const activeSoldiers = this.soldiers.filter((s) => s.state === 'active' && s.vaultTimer <= 0);
    const corrX = new Map<number, number>();
    const corrY = new Map<number, number>();
    const colDvX = new Map<number, number>();
    const colDvY = new Map<number, number>();

    for (let i = 0; i < activeSoldiers.length; i++) {
      for (let j = i + 1; j < activeSoldiers.length; j++) {
        const a = activeSoldiers[i];
        const b = activeSoldiers[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = hypot(dx, dy);
        const minDist = a.radius + b.radius;
        if (dist >= minDist) continue;

        if (dist < 1e-4) {
          dx = 0;
          dy = a.team === 0 ? -0.01 : 0.01;
          dist = 0.01;
        }
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        const invA = 1 / a.mass;
        const invB = 1 / b.mass;
        const invSum = invA + invB;

        // Mass-weighted separation
        corrX.set(a.id, (corrX.get(a.id) || 0) - nx * overlap * (invA / invSum));
        corrY.set(a.id, (corrY.get(a.id) || 0) - ny * overlap * (invA / invSum));
        corrX.set(b.id, (corrX.get(b.id) || 0) + nx * overlap * (invB / invSum));
        corrY.set(b.id, (corrY.get(b.id) || 0) + ny * overlap * (invB / invSum));

        // Momentum transfer along normal
        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal < 0) {
          const restitution = 0.35;
          const imp = (-(1 + restitution) * velAlongNormal) / invSum;
          colDvX.set(a.id, (colDvX.get(a.id) || 0) - imp * invA * nx);
          colDvY.set(a.id, (colDvY.get(a.id) || 0) - imp * invA * ny);
          colDvX.set(b.id, (colDvX.get(b.id) || 0) + imp * invB * nx);
          colDvY.set(b.id, (colDvY.get(b.id) || 0) + imp * invB * ny);
        }
      }
    }

    for (const s of activeSoldiers) {
      s.x += corrX.get(s.id) || 0;
      s.y += corrY.get(s.id) || 0;
      s.vx += colDvX.get(s.id) || 0;
      s.vy += colDvY.get(s.id) || 0;
    }

    // 6. Soldier vs Structure (Barricade & Cabin) solid AABB collisions
    for (const s of activeSoldiers) {
      for (const st of this.structures) {
        if (!st.alive) continue;
        const half = COMPONENTS[st.type].radius;
        const closestX = clamp(s.x, st.x - half, st.x + half);
        const closestY = clamp(s.y, st.y - half, st.y + half);
        const dx = s.x - closestX;
        const dy = s.y - closestY;
        const dist = hypot(dx, dy);
        if (dist < s.radius) {
          if (dist > 1e-4) {
            const nx = dx / dist;
            const ny = dy / dist;
            const pen = s.radius - dist;
            s.x += nx * pen;
            s.y += ny * pen;
            const vn = s.vx * nx + s.vy * ny;
            if (vn < 0) {
              s.vx -= 1.35 * vn * nx;
              s.vy -= 1.35 * vn * ny;
            }
          } else {
            s.y += s.y >= st.y ? s.radius : -s.radius;
          }
        }
      }
    }

    // 7. Deck Boundaries, Breakable Side/Rear Rails, and Overboard Water Splash!
    for (const s of activeSoldiers) {
      if (s.supportRaft === null) continue;
      const team = s.supportRaft;
      const raft = this.rafts[team];
      const localRow = clamp(
        Math.floor(team === 0 ? s.y - raft.prowY : raft.prowY - s.y),
        0,
        this.rules.rows - 1
      );
      const localCol = clamp(Math.floor(s.x - this.rules.deckLeft), 0, this.rules.cols - 1);

      let fellOverboard = false;

      // Left edge check
      if (s.x < this.rules.deckLeft + s.radius * 0.45) {
        const rail = this._findIntactRail(team, 'left', localRow);
        if (rail) {
          const impact = Math.abs(s.vx);
          s.x = this.rules.deckLeft + s.radius * 0.55;
          if (s.vx < -0.35) {
            s.vx = -s.vx * 0.45;
            const rdmg = Math.round(18 + impact * 10);
            pendingRailDmg.set(rail.id, (pendingRailDmg.get(rail.id) || 0) + rdmg);
            this._emit({ type: 'rail_hit', team, x: this.rules.deckLeft, y: s.y });
          } else {
            s.vx = Math.max(0, s.vx);
          }
        } else if (s.x < this.rules.deckLeft - 0.08) {
          fellOverboard = true;
        }
      }

      // Right edge check
      if (!fellOverboard && s.x > this.rules.deckRight - s.radius * 0.45) {
        const rail = this._findIntactRail(team, 'right', localRow);
        if (rail) {
          const impact = Math.abs(s.vx);
          s.x = this.rules.deckRight - s.radius * 0.55;
          if (s.vx > 0.35) {
            s.vx = -s.vx * 0.45;
            const rdmg = Math.round(18 + impact * 10);
            pendingRailDmg.set(rail.id, (pendingRailDmg.get(rail.id) || 0) + rdmg);
            this._emit({ type: 'rail_hit', team, x: this.rules.deckRight, y: s.y });
          } else {
            s.vx = Math.min(0, s.vx);
          }
        } else if (s.x > this.rules.deckRight + 0.08) {
          fellOverboard = true;
        }
      }

      // Rear stern edge check
      if (!fellOverboard) {
        const pastRear =
          team === 0 ? s.y > raft.sternY - s.radius * 0.45 : s.y < raft.sternY + s.radius * 0.45;
        const farPastRear = team === 0 ? s.y > raft.sternY + 0.08 : s.y < raft.sternY - 0.08;
        if (pastRear) {
          const rail = this._findIntactRail(team, 'rear', localCol);
          if (rail) {
            const outwardV = team === 0 ? s.vy : -s.vy;
            s.y = team === 0 ? raft.sternY - s.radius * 0.55 : raft.sternY + s.radius * 0.55;
            if (outwardV > 0.35) {
              s.vy = -s.vy * 0.45;
              const rdmg = Math.round(18 + outwardV * 10);
              pendingRailDmg.set(rail.id, (pendingRailDmg.get(rail.id) || 0) + rdmg);
              this._emit({ type: 'rail_hit', team, x: s.x, y: raft.sternY });
            } else {
              s.vy = team === 0 ? Math.min(0, s.vy) : Math.max(0, s.vy);
            }
          } else if (farPastRear) {
            fellOverboard = true;
          }
        }
      }

      // Front prow edge check when rafts are NOT in contact (open water gap!)
      if (!fellOverboard && this.phase !== 'contact') {
        const farPastProw = team === 0 ? s.y < raft.prowY - 0.1 : s.y > raft.prowY + 0.1;
        if (farPastProw) {
          fellOverboard = true;
        }
      }

      if (fellOverboard) {
        s.state = 'falling';
        s.supportRaft = null;
        s.fallTimer = 0.48;
        s.panicTimer = 0.48;
        this.overboardCount[s.team]++;
        this._emit({ type: 'splash', team: s.team, x: s.x, y: s.y });
      }
    }

    // 8. Apply all Damage simultaneously (Soldiers, Structures, Rails)
    for (const [id, dmg] of pendingSoldierDmg.entries()) {
      const s = this.soldiers.find((u) => u.id === id);
      if (!s || s.state !== 'active' || dmg <= 0) continue;
      s.hp = Math.max(0, s.hp - dmg);
      s.hitFlash = 0.18;
      if (s.hp <= 0) {
        s.state = 'dead';
        this._emit({ type: 'ko', team: s.team, x: s.x, y: s.y });
      }
    }

    for (const [id, dmg] of pendingStructDmg.entries()) {
      const st = this.structures.find((x) => x.id === id);
      if (!st || !st.alive || dmg <= 0) continue;
      st.hp = Math.max(0, st.hp - dmg);
      st.hitFlash = 0.2;
      if (st.hp <= 0) {
        st.alive = false;
        if (st.type === 'barricade') {
          this._emit({ type: 'barricade_break', team: st.team, x: st.x, y: st.y });
        }
      }
    }

    for (const [id, dmg] of pendingRailDmg.entries()) {
      const rl = this.rails.find((x) => x.id === id);
      if (!rl || !rl.alive || dmg <= 0) continue;
      rl.hp = Math.max(0, rl.hp - dmg);
      rl.hitFlash = 0.22;
      if (rl.hp <= 0) {
        rl.alive = false;
        this._emit({ type: 'rail_break', team: rl.team, x: this.rules.arenaWidth * 0.5, y: this.rafts[rl.team].prowY });
      }
    }

    // 9. Victory Check (Section 8)
    const c0 = this.structures.find((st) => st.team === 0 && st.type === 'cabin');
    const c1 = this.structures.find((st) => st.team === 1 && st.type === 'cabin');
    const c0Dead = !c0 || !c0.alive || c0.hp <= 0;
    const c1Dead = !c1 || !c1.alive || c1.hp <= 0;

    if (c0Dead && c1Dead) {
      this.status = 'draw';
      this.winner = 'draw';
      this.reason = 'Both Captain Cabins collapsed together!';
    } else if (c1Dead) {
      this.status = 'team0';
      this.winner = 'team0';
      this.reason = "Enemy Captain's Cabin destroyed!";
    } else if (c0Dead) {
      this.status = 'team1';
      this.winner = 'team1';
      this.reason = "Your Captain's Cabin was destroyed!";
    } else if (this.tick >= this.rules.maxTicks) {
      const hp0 = Math.round(c0?.hp ?? 0);
      const hp1 = Math.round(c1?.hp ?? 0);
      if (hp0 > hp1) {
        this.status = 'team0';
        this.winner = 'team0';
        this.reason = `Time up! Your Cabin held stronger (${hp0} vs ${hp1} HP)!`;
      } else if (hp1 > hp0) {
        this.status = 'team1';
        this.winner = 'team1';
        this.reason = `Time up! Rival Cabin held stronger (${hp1} vs ${hp0} HP)!`;
      } else {
        this.status = 'draw';
        this.winner = 'draw';
        this.reason = `Time up! Dead tie at ${hp0} Cabin HP!`;
      }
    }

    return this.getSnapshot();
  }

  private _explodeBomb(
    p: SimProjectile,
    pendingSoldierDmg: Map<number, number>,
    pendingStructDmg: Map<number, number>,
    impulseX: Map<number, number>,
    impulseY: Map<number, number>
  ): void {
    const enemyTeam: Team = p.team === 0 ? 1 : 0;
    const rad = p.splashRadius;

    for (const s of this.soldiers) {
      if (s.state !== 'active' || s.vaultTimer > 0) continue;
      const dx = s.x - p.x;
      const dy = s.y - p.y;
      const dist = hypot(dx, dy);
      if (dist > rad) continue;
      const falloff = 1 - (dist / rad) * 0.65;
      const nx = dist > 0.04 ? dx / dist : 0;
      const ny = dist > 0.04 ? dy / dist : s.team === 0 ? 1 : -1;
      const nLen = hypot(nx, ny) || 1;

      if (s.team === enemyTeam) {
        pendingSoldierDmg.set(s.id, (pendingSoldierDmg.get(s.id) || 0) + Math.round(p.damage * falloff));
        const push = (p.knockback * falloff) / s.mass;
        impulseX.set(s.id, (impulseX.get(s.id) || 0) + (nx / nLen) * push);
        impulseY.set(s.id, (impulseY.get(s.id) || 0) + (ny / nLen) * push);
        s.panicTimer = Math.max(s.panicTimer, 0.55);
      } else {
        // Gentle physical blast jostle on allies without friendly-fire cabin suicide
        const push = (p.knockback * 0.3 * falloff) / s.mass;
        impulseX.set(s.id, (impulseX.get(s.id) || 0) + (nx / nLen) * push);
        impulseY.set(s.id, (impulseY.get(s.id) || 0) + (ny / nLen) * push);
      }
    }

    for (const st of this.structures) {
      if (!st.alive || st.team !== enemyTeam) continue;
      const dist = hypot(st.x - p.x, st.y - p.y);
      if (dist <= rad + 0.25) {
        const falloff = Math.max(0.45, 1 - (dist / (rad + 0.25)) * 0.5);
        pendingStructDmg.set(st.id, (pendingStructDmg.get(st.id) || 0) + Math.round(p.damage * falloff));
        if (st.type === 'cabin') {
          this._emit({ type: 'cabin_hit', team: st.team, x: st.x, y: st.y, intensity: p.damage });
        }
      }
    }

    this._emit({ type: 'bomb_explode', team: p.team, x: p.x, y: p.y, radius: rad });
  }

  private _cannonSplashPush(
    p: SimProjectile,
    directSoldierId: number,
    impulseX: Map<number, number>,
    impulseY: Map<number, number>
  ): void {
    const enemyTeam: Team = p.team === 0 ? 1 : 0;
    const rad = p.splashRadius;
    if (rad <= 0) return;
    for (const s of this.soldiers) {
      if (s.state !== 'active' || s.team !== enemyTeam || s.id === directSoldierId || s.vaultTimer > 0) continue;
      const dx = s.x - p.x;
      const dy = s.y - p.y;
      const dist = hypot(dx, dy);
      if (dist > rad) continue;
      const nx = dist > 0.04 ? dx / dist : 0;
      const ny = dist > 0.04 ? dy / dist : enemyTeam === 0 ? 1 : -1;
      const push = (p.knockback * 0.45 * (1 - dist / rad)) / s.mass;
      impulseX.set(s.id, (impulseX.get(s.id) || 0) + nx * push);
      impulseY.set(s.id, (impulseY.get(s.id) || 0) + ny * push);
    }
  }

  runToCompletion(): SimResult {
    while (this.status === 'running') this.step();
    const c0 = this.structures.find((st) => st.team === 0 && st.type === 'cabin');
    const c1 = this.structures.find((st) => st.team === 1 && st.type === 'cabin');
    const a0 = this.soldiers.filter((s) => s.team === 0 && s.state === 'active').length;
    const a1 = this.soldiers.filter((s) => s.team === 1 && s.state === 'active').length;
    return {
      winner: this.winner ?? 'draw',
      reason: this.reason ?? 'Battle completed',
      ticks: this.tick,
      duration: Number(this.time.toFixed(1)),
      collisions: this.collisionCount,
      cabinHp: [Math.round(c0?.hp ?? 0), Math.round(c1?.hp ?? 0)],
      aliveSoldiers: [a0, a1],
      overboardCount: [this.overboardCount[0], this.overboardCount[1]]
    };
  }

  getSnapshot(): SimSnapshot {
    const c0 = this.structures.find((st) => st.team === 0 && st.type === 'cabin');
    const c1 = this.structures.find((st) => st.team === 1 && st.type === 'cabin');
    return {
      tick: this.tick,
      time: Number(this.time.toFixed(1)),
      phase: this.phase,
      collisionCount: this.collisionCount,
      status: this.status,
      winner: this.winner,
      reason: this.reason,
      rafts: this.rafts,
      soldiers: this.soldiers,
      structures: this.structures,
      rails: this.rails,
      projectiles: this.projectiles,
      cabins: [c0, c1],
      events: this.events
    };
  }
}
