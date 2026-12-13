import { DEFAULT_RULES } from '../config/rules.ts';
import { OCEAN_THEME } from '../config/themes.ts';
import type { SimEvent, SimSnapshot, Team } from '../engine/types.ts';
import {
  drawBarricade,
  drawCabin,
  drawRailSegment,
  drawRamProw,
  drawSoldierMascot
} from './mascots.ts';
import { drawSunlitOcean, drawTactileRaftHull } from './oceanArt.ts';

interface VfxRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  age: number;
  life: number;
  lineWidth: number;
  label?: string;
}

interface VfxSlash {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  age: number;
  life: number;
}

interface VfxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  life: number;
  rot: number;
  vrot: number;
  gravity?: number;
  kind: 'splinter' | 'droplet' | 'spark' | 'smoke' | 'plank' | 'star';
}

const MAX_PARTICLES = 180;

export class RaftBattleRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rings: VfxRing[] = [];
  private slashes: VfxSlash[] = [];
  private particles: VfxParticle[] = [];
  private shakeTime = 0;
  private shakeMag = 0;
  private flashAlpha = 0;
  private lastTick = -1;
  private cssW = 390;
  private cssH = 800;
  private scale = 48;
  private offsetX = 0;
  private offsetY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
  }

  resetEffects(): void {
    this.rings = [];
    this.slashes = [];
    this.particles = [];
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.flashAlpha = 0;
    this.lastTick = -1;
  }

  private pushParticle(p: VfxParticle): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private computeTransform(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = Math.max(240, Math.round(rect.width));
    this.cssH = Math.max(300, Math.round(rect.height));
    const pw = Math.round(this.cssW * dpr);
    const ph = Math.round(this.cssH * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Reserve breathing space for floating top Cabin HUD and bottom playback bar
    const topSafe = Math.min(72, this.cssH * 0.1);
    const botSafe = Math.min(76, this.cssH * 0.11);
    const availW = this.cssW - 10;
    const availH = Math.max(220, this.cssH - topSafe - botSafe);
    this.scale = Math.min(availW / DEFAULT_RULES.arenaWidth, availH / DEFAULT_RULES.arenaHeight);
    this.offsetX = (this.cssW - DEFAULT_RULES.arenaWidth * this.scale) / 2;
    this.offsetY = topSafe + (availH - DEFAULT_RULES.arenaHeight * this.scale) / 2;
  }

  private wx(x: number): number {
    return this.offsetX + x * this.scale;
  }

  private wy(y: number): number {
    return this.offsetY + y * this.scale;
  }

  ingestEvents(events: SimEvent[], splashLabel = 'SPLASH!'): void {
    for (const ev of events) {
      const x = ev.x ?? DEFAULT_RULES.arenaWidth / 2;
      const y = ev.y ?? DEFAULT_RULES.contactY;

      if (ev.type === 'raft_collision') {
        this.shakeTime = ev.ramHit ? 0.38 : 0.24;
        this.shakeMag = ev.ramHit ? 9.0 : 5.2;
        if (ev.ramHit) {
          this.flashAlpha = 0.28;
        }
        this.rings.push({
          x,
          y,
          maxR: ev.ramHit ? 2.25 : 1.4,
          color: ev.ramHit ? '#ffe066' : '#ffffff',
          age: 0,
          life: 0.48,
          lineWidth: ev.ramHit ? 4.8 : 3.2,
          label: ev.ramHit ? 'CRASH!' : 'CLASH!'
        });
        const count = ev.ramHit ? 16 : 10;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const spd = 2.2 + (i % 3) * 1.4;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd * 0.55,
            size: 4 + (i % 3) * 2,
            color: i % 2 === 0 ? '#e3a664' : '#ffffff',
            age: 0,
            life: 0.52,
            rot: ang,
            vrot: (i % 2 === 0 ? 1 : -1) * 11,
            kind: i % 2 === 0 ? 'splinter' : 'droplet'
          });
        }
      } else if (ev.type === 'splash') {
        this.rings.push({
          x,
          y,
          maxR: 1.35,
          color: '#ffffff',
          age: 0,
          life: 0.68,
          lineWidth: 3.6,
          label: splashLabel
        });
        this.rings.push({
          x,
          y,
          maxR: 0.85,
          color: '#b8f5ff',
          age: 0.08,
          life: 0.62,
          lineWidth: 2.5
        });
        // Tall geyser droplets arching up and splashing down
        for (let i = 0; i < 12; i++) {
          const spread = (i / 11 - 0.5) * 3.4;
          this.pushParticle({
            x,
            y,
            vx: spread,
            vy: -2.4 - (i % 3) * 1.1,
            size: 3.5 + (i % 3) * 1.5,
            color: i % 2 === 0 ? '#ffffff' : '#9eefff',
            age: 0,
            life: 0.54,
            rot: 0,
            vrot: 0,
            gravity: 7.5,
            kind: 'droplet'
          });
        }
      } else if (ev.type === 'bomb_explode') {
        this.shakeTime = Math.max(this.shakeTime, 0.22);
        this.shakeMag = Math.max(this.shakeMag, 4.8);
        this.rings.push({
          x,
          y,
          maxR: ev.radius ?? 1.45,
          color: '#ff964f',
          age: 0,
          life: 0.44,
          lineWidth: 4.5,
          label: 'BOOM!'
        });
        // Multi-puff cartoon explosion cloud (core + flame + smoke)
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.3;
          const spd = 0.9 + (i % 2) * 0.7;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 7 + (i % 2) * 3,
            color: i % 2 === 0 ? '#fff6cc' : '#ffad5a',
            age: 0,
            life: 0.38,
            rot: 0,
            vrot: 0,
            kind: 'smoke'
          });
        }
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * (2.6 + (i % 3)),
            vy: Math.sin(ang) * (2.6 + (i % 3)),
            size: 4.5 + (i % 3) * 1.8,
            color: i % 2 === 0 ? '#ffe052' : '#ff6b47',
            age: 0,
            life: 0.46,
            rot: ang,
            vrot: 8,
            kind: 'spark'
          });
        }
      } else if (ev.type === 'cannon_fire') {
        // Muzzle flash + puff of white cannon smoke
        this.rings.push({
          x,
          y,
          maxR: 0.45,
          color: '#ffe899',
          age: 0,
          life: 0.18,
          lineWidth: 3
        });
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * 1.15,
            vy: Math.sin(ang) * 1.15,
            size: 6 + (i % 2) * 3,
            color: i === 0 ? '#ffe280' : '#fffdf7',
            age: 0,
            life: 0.4,
            rot: 0,
            vrot: 0,
            kind: 'smoke'
          });
        }
      } else if (ev.type === 'cannon_hit' || ev.type === 'cabin_hit') {
        this.shakeTime = Math.max(this.shakeTime, 0.16);
        this.shakeMag = Math.max(this.shakeMag, 3.8);
        this.rings.push({
          x,
          y,
          maxR: ev.type === 'cabin_hit' ? 0.78 : 0.95,
          color: '#ffd166',
          age: 0,
          life: 0.3,
          lineWidth: 3.5
        });
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * 2.1,
            vy: Math.sin(ang) * 2.1,
            size: 4,
            color: i % 2 === 0 ? '#ffe052' : '#d9985b',
            age: 0,
            life: 0.35,
            rot: ang,
            vrot: 9,
            kind: i % 2 === 0 ? 'spark' : 'splinter'
          });
        }
      } else if (ev.type === 'melee') {
        // Crisp comic slash arc
        const dirAngle = ev.team === 0 ? -Math.PI / 2 : Math.PI / 2;
        this.slashes.push({
          x,
          y,
          angle: dirAngle + ((this.lastTick % 5) - 2) * 0.18,
          radius: 0.44,
          color: ev.team === 0 ? '#e0f4ff' : '#ffe3e8',
          age: 0,
          life: 0.18
        });
      } else if (ev.type === 'shield_block') {
        this.rings.push({
          x,
          y,
          maxR: 0.68,
          color: '#7dd3fc',
          age: 0,
          life: 0.28,
          lineWidth: 3.2
        });
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + 0.4;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * 1.8,
            vy: Math.sin(ang) * 1.8,
            size: 3.6,
            color: '#bae6fd',
            age: 0,
            life: 0.28,
            rot: ang,
            vrot: 6,
            kind: 'star'
          });
        }
      } else if (ev.type === 'charge') {
        this.rings.push({
          x,
          y,
          maxR: 0.9,
          color: OCEAN_THEME.gold,
          age: 0,
          life: 0.32,
          lineWidth: 3.6
        });
      } else if (ev.type === 'rail_break' || ev.type === 'barricade_break') {
        // Flying splinters + drifting wooden planks in the water
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * 2.2,
            vy: Math.sin(ang) * 2.2,
            size: 5,
            color: '#d9985b',
            age: 0,
            life: 0.48,
            rot: ang,
            vrot: 11,
            kind: 'splinter'
          });
        }
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2 + 0.5;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * 0.9,
            vy: Math.sin(ang) * 0.9,
            size: 7.5,
            color: i % 2 === 0 ? '#d89b5e' : '#c6874a',
            age: 0,
            life: 1.45,
            rot: ang,
            vrot: (i % 2 === 0 ? 1 : -1) * 1.6,
            kind: 'plank'
          });
        }
      } else if (ev.type === 'rail_hit') {
        this.rings.push({
          x,
          y,
          maxR: 0.45,
          color: '#ffe29a',
          age: 0,
          life: 0.2,
          lineWidth: 2.5
        });
      } else if (ev.type === 'ko') {
        // Playful comic KO star burst + soft white puff
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * 1.7,
            vy: Math.sin(ang) * 1.7,
            size: 4.5,
            color: i % 2 === 0 ? '#ffe066' : '#ffffff',
            age: 0,
            life: 0.42,
            rot: ang,
            vrot: 7,
            kind: i % 2 === 0 ? 'star' : 'smoke'
          });
        }
      } else if (ev.type === 'ninja_vault') {
        this.rings.push({
          x,
          y,
          maxR: 0.72,
          color: '#c4b5fd',
          age: 0,
          life: 0.32,
          lineWidth: 2.8
        });
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          this.pushParticle({
            x,
            y,
            vx: Math.cos(ang) * 1.4,
            vy: Math.sin(ang) * 1.4,
            size: 5 + (i % 2) * 2,
            color: i % 2 === 0 ? '#ddd6fe' : '#f5f3ff',
            age: 0,
            life: 0.36,
            rot: 0,
            vrot: 0,
            kind: 'smoke'
          });
        }
      }
    }
  }

  private stepVfx(dt: number): void {
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);

    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);

    for (const sl of this.slashes) sl.age += dt;
    this.slashes = this.slashes.filter((sl) => sl.age < sl.life);

    for (const p of this.particles) {
      p.age += dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const drag = p.kind === 'plank' ? 0.96 : 0.93;
      p.vx *= drag;
      p.vy *= drag;
      p.rot += p.vrot * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }

  render(
    snap: SimSnapshot,
    animDt = 1 / 60,
    finisher?: { x: number; y: number; alpha: number } | null
  ): void {
    this.computeTransform();
    if (snap.tick !== this.lastTick) {
      this.ingestEvents(snap.events);
      this.lastTick = snap.tick;
    }
    this.stepVfx(Math.min(0.05, animDt));

    const ctx = this.ctx;
    const s = this.scale;
    const t = snap.time;

    // 1. Living sunlit tropical ocean backdrop
    drawSunlitOcean(ctx, this.cssW, this.cssH, t, false);

    // Camera shake on collisions & explosions
    ctx.save();
    if (this.shakeTime > 0) {
      const mag = this.shakeMag * (this.shakeTime / 0.36);
      const jx = Math.sin(t * 95) * mag;
      const jy = Math.cos(t * 110) * mag;
      ctx.translate(jx, jy);
    }

    // 1b. Floating wood plank debris in water (underneath rafts)
    for (const p of this.particles) {
      if (p.kind !== 'plank') continue;
      const a = Math.max(0, 1 - p.age / p.life);
      ctx.save();
      ctx.globalAlpha = Math.min(0.9, a * 1.4);
      ctx.translate(this.wx(p.x), this.wy(p.y) + Math.sin(t * 4 + p.rot) * 1.5);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = OCEAN_THEME.outline;
      ctx.lineWidth = 1.4;
      ctx.fillRect(-p.size, -p.size * 0.34, p.size * 2, p.size * 0.68);
      ctx.strokeRect(-p.size, -p.size * 0.34, p.size * 2, p.size * 0.68);
      ctx.restore();
    }

    // 2. Draw both tactile 2.5D wooden rafts with water wakes
    for (const raft of snap.rafts) {
      this.drawRaftHull(raft.team, raft.prowY, raft.sternY, raft.vy, raft.shakeTimer, t);
    }

    // 3. Draw Battering Rams on prows
    for (const raft of snap.rafts) {
      if (raft.ramCol !== null) {
        const cx = this.wx(DEFAULT_RULES.deckLeft + raft.ramCol + 0.5);
        const py = this.wy(raft.prowY);
        drawRamProw(ctx, cx, py, s, raft.team === 0 ? -1 : 1, raft.team);
      }
    }

    // 4. Draw intact Side & Rear Rails
    for (const rail of snap.rails) {
      if (!rail.alive) continue;
      const raft = snap.rafts[rail.team];
      const topY = Math.min(raft.prowY, raft.sternY);
      const xL = this.wx(DEFAULT_RULES.deckLeft) - 4;
      const xR = this.wx(DEFAULT_RULES.deckRight) + 4;
      const thick = Math.max(5, s * 0.14);
      if (rail.edge === 'left' || rail.edge === 'right') {
        const rx = rail.edge === 'left' ? xL : xR;
        const yWorld =
          rail.team === 0 ? raft.prowY + rail.index : raft.prowY - rail.index - 1;
        drawRailSegment(
          ctx,
          rx,
          this.wy(yWorld) + 3,
          rx,
          this.wy(yWorld + 1) - 3,
          thick,
          rail.team,
          rail.hp / rail.maxHp,
          rail.hitFlash
        );
      } else {
        const yRear = this.wy(rail.team === 0 ? raft.sternY : topY) + (rail.team === 0 ? 4 : -4);
        const x1 = this.wx(DEFAULT_RULES.deckLeft + rail.index) + 3;
        const x2 = this.wx(DEFAULT_RULES.deckLeft + rail.index + 1) - 3;
        drawRailSegment(ctx, x1, yRear, x2, yRear, thick, rail.team, rail.hp / rail.maxHp, rail.hitFlash);
      }
    }

    // 4b. Bomb landing danger telegraph rings on deck
    for (const proj of snap.projectiles) {
      if (!proj.alive || proj.kind !== 'bomb') continue;
      const u = Math.min(1, proj.flightTime / Math.max(0.01, proj.flightDuration));
      const tx = this.wx(proj.targetX);
      const ty = this.wy(proj.targetY);
      const rad = Math.max(s * 0.35, proj.splashRadius * s * 0.65);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 110, 72, ${(0.35 + u * 0.45).toFixed(2)})`;
      ctx.fillStyle = `rgba(255, 130, 82, ${(0.08 + u * 0.14).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(tx, ty, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Draw falling soldiers first (so they tumble beneath raft rim into water)
    for (const sol of snap.soldiers) {
      if (sol.state !== 'falling') continue;
      const ratio = Math.max(0, 1 - sol.fallTimer / 0.42);
      ctx.save();
      ctx.translate(this.wx(sol.x), this.wy(sol.y));
      ctx.rotate(sol.fallTimer * 14 * (sol.team === 0 ? 1 : -1));
      ctx.scale(0.45 + ratio * 0.65, 0.45 + ratio * 0.65);
      ctx.globalAlpha = 0.35 + ratio * 0.65;
      drawSoldierMascot(ctx, sol.type, sol.team, 0, 0, s * 0.88, {
        mood: 'panic',
        time: t,
        facingY: sol.facingY
      });
      ctx.restore();
    }

    // 6. Depth-sorted deck structures & active soldiers (by y)
    const drawables: Array<{ y: number; draw: () => void }> = [];

    for (const st of snap.structures) {
      if (!st.alive) continue;
      drawables.push({
        y: st.y,
        draw: () => {
          if (st.type === 'cabin') {
            drawCabin(ctx, st.team, this.wx(st.x), this.wy(st.y), s * 0.94, st.hp / st.maxHp, t, st.hitFlash);
          } else {
            drawBarricade(ctx, st.team, this.wx(st.x), this.wy(st.y), s * 0.88, st.hp / st.maxHp, st.hitFlash);
          }
        }
      });
    }

    for (const sol of snap.soldiers) {
      if (sol.state !== 'active') continue;
      const isVaulting = sol.vaultTimer > 0 && sol.vaultDuration > 0;
      drawables.push({
        y: isVaulting ? sol.y + 4 : sol.y,
        draw: () => {
          const mood =
            sol.panicTimer > 0.05
              ? 'panic'
              : sol.blockFlash > 0.05
                ? 'block'
                : sol.attackFlash > 0.05 || isVaulting
                  ? 'attack'
                  : 'idle';
          const sx = this.wx(sol.x);
          const sy = this.wy(sol.y);
          if (isVaulting) {
            const u = 1 - sol.vaultTimer / sol.vaultDuration;
            const arc = Math.sin(u * Math.PI);
            const liftPx = arc * s * 1.15;
            // Ground shadow underneath airborne ninja
            ctx.save();
            ctx.fillStyle = `rgba(28, 22, 42, ${(0.28 * (1 - arc * 0.45)).toFixed(2)})`;
            ctx.beginPath();
            ctx.ellipse(sx, sy + s * 0.14, s * (0.28 - arc * 0.08), s * (0.14 - arc * 0.04), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.translate(sx, sy - liftPx);
            ctx.rotate(u * Math.PI * 2 * (sol.team === 0 ? 1 : -1));
            drawSoldierMascot(ctx, sol.type, sol.team, 0, 0, s * (0.88 + arc * 0.14), {
              mood,
              time: t,
              hpRatio: sol.hp / sol.maxHp,
              facingX: sol.facingX,
              facingY: sol.facingY,
              vx: sol.vx,
              vy: sol.vy,
              charging: false,
              hitFlash: sol.hitFlash,
              attackFlash: sol.attackFlash,
              blockFlash: sol.blockFlash,
              showHpBar: false
            });
            ctx.restore();
            return;
          }
          drawSoldierMascot(ctx, sol.type, sol.team, sx, sy, s * 0.88, {
            mood,
            time: t,
            hpRatio: sol.hp / sol.maxHp,
            facingX: sol.facingX,
            facingY: sol.facingY,
            vx: sol.vx,
            vy: sol.vy,
            charging: sol.chargingTimer > 0,
            hitFlash: sol.hitFlash,
            attackFlash: sol.attackFlash,
            blockFlash: sol.blockFlash,
            showHpBar: true
          });
        }
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // 7. Projectiles (arrows with motion streaks, arcing bombs, heavy cannonballs with fiery trails)
    for (const proj of snap.projectiles) {
      if (!proj.alive) continue;
      const px = this.wx(proj.x);
      const py = this.wy(proj.y);

      if (proj.kind === 'arrow') {
        const ang = Math.atan2(proj.vy, proj.vx);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        // Tapered motion streak behind arrow
        ctx.strokeStyle = 'rgba(255, 252, 232, 0.55)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-s * 0.54, 0);
        ctx.lineTo(-s * 0.16, 0);
        ctx.stroke();

        ctx.strokeStyle = OCEAN_THEME.outline;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-s * 0.24, 0);
        ctx.lineTo(s * 0.2, 0);
        ctx.stroke();
        ctx.strokeStyle = '#fff3c4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-s * 0.22, 0);
        ctx.lineTo(s * 0.18, 0);
        ctx.stroke();

        // Crisp arrowhead
        ctx.fillStyle = OCEAN_THEME.steelLight;
        ctx.strokeStyle = OCEAN_THEME.outline;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s * 0.26, 0);
        ctx.lineTo(s * 0.13, -s * 0.08);
        ctx.lineTo(s * 0.13, s * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fletching
        ctx.fillStyle = proj.team === 0 ? OCEAN_THEME.teamBlue : OCEAN_THEME.teamRed;
        ctx.beginPath();
        ctx.arc(-s * 0.22, 0, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (proj.kind === 'bomb') {
        const u = Math.min(1, proj.flightTime / Math.max(0.01, proj.flightDuration));
        const arcHeight = Math.sin(u * Math.PI) * s * 1.18;
        // Ground shadow (scales slightly smaller at apex)
        const shadowScale = 1 - Math.sin(u * Math.PI) * 0.35;
        ctx.fillStyle = 'rgba(30, 22, 18, 0.26)';
        ctx.beginPath();
        ctx.ellipse(px, py, s * 0.18 * shadowScale, s * 0.095 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Round cartoon bomb aloft
        const by = py - arcHeight;
        ctx.fillStyle = '#383444';
        ctx.strokeStyle = OCEAN_THEME.outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, by, s * 0.19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glossy specular dot on bomb
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.beginPath();
        ctx.arc(px - s * 0.06, by - s * 0.06, s * 0.055, 0, Math.PI * 2);
        ctx.fill();

        // Flickering glowing spark
        const sparkR = s * (0.075 + Math.abs(Math.sin(t * 28)) * 0.035);
        ctx.fillStyle = '#ff8f47';
        ctx.beginPath();
        ctx.arc(px + s * 0.1, by - s * 0.16, sparkR * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff394';
        ctx.beginPath();
        ctx.arc(px + s * 0.1, by - s * 0.16, sparkR * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (proj.kind === 'cannonball') {
        // Multi-step fiery smoke ribbon trail
        for (let step = 3; step >= 1; step--) {
          const tx = px - proj.vx * 0.012 * step * s;
          const ty = py - proj.vy * 0.012 * step * s;
          const tr = s * (0.19 - step * 0.035);
          ctx.fillStyle =
            step === 1
              ? 'rgba(255, 196, 86, 0.62)'
              : step === 2
                ? 'rgba(255, 132, 68, 0.42)'
                : 'rgba(255, 250, 240, 0.34)';
          ctx.beginPath();
          ctx.arc(tx, ty, Math.max(2, tr), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#3d374c';
        ctx.strokeStyle = OCEAN_THEME.outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, py, s * 0.21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(px - s * 0.06, py - s * 0.06, s * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 8. Melee slash arcs
    for (const sl of this.slashes) {
      const u = Math.min(1, sl.age / sl.life);
      ctx.save();
      ctx.translate(this.wx(sl.x), this.wy(sl.y));
      ctx.rotate(sl.angle);
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = Math.max(2.5, (1 - u * 0.5) * 5.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius * s * (0.8 + u * 0.35), -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Visual VFX particles & expressive rings (ZERO numeric damage popups!)
    for (const p of this.particles) {
      if (p.kind === 'plank') continue;
      const a = Math.max(0, 1 - p.age / p.life);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.kind === 'splinter') {
        ctx.translate(this.wx(p.x), this.wy(p.y));
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
      } else if (p.kind === 'star') {
        ctx.translate(this.wx(p.x), this.wy(p.y));
        ctx.rotate(p.rot);
        const r = p.size * (0.6 + a * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.3, -r * 0.3);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.3, r * 0.3);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.3, r * 0.3);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.3, -r * 0.3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(
          this.wx(p.x),
          this.wy(p.y),
          p.size * (p.kind === 'smoke' ? 1 + p.age * 1.45 : a + 0.32),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }

    for (const r of this.rings) {
      const u = Math.min(1, r.age / r.life);
      const rad = (0.25 + u * r.maxR) * s;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(this.wx(r.x), this.wy(r.y), rad, 0, Math.PI * 2);
      ctx.stroke();

      // Expressive comic impact / splash words (non-numeric, playful!)
      if (r.label && u < 0.85) {
        ctx.font = `900 ${Math.round(Math.max(12, s * 0.28))}px "Nunito", "Quicksand", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const ly = this.wy(r.y) - u * s * 0.45;
        ctx.strokeStyle = OCEAN_THEME.outline;
        ctx.lineWidth = 4;
        ctx.strokeText(r.label, this.wx(r.x), ly);
        ctx.fillStyle = r.color;
        ctx.fillText(r.label, this.wx(r.x), ly);
      }
      ctx.restore();
    }

    ctx.restore();

    // Brief warm screen flash on big ram hits
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 240, 180, ${this.flashAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }

    // 0.35x Finisher Cam warm radial spotlight on fatal blow
    if (finisher && finisher.alpha > 0.01) {
      const fx = this.wx(finisher.x);
      const fy = this.wy(finisher.y);
      const innerR = Math.max(48, s * 1.35);
      const outerR = Math.max(this.cssW, this.cssH) * 0.82;
      const grad = ctx.createRadialGradient(fx, fy, innerR, fx, fy, outerR);
      grad.addColorStop(0, 'rgba(255, 232, 160, 0)');
      grad.addColorStop(0.55, `rgba(38, 22, 16, ${(0.24 * finisher.alpha).toFixed(2)})`);
      grad.addColorStop(1, `rgba(24, 14, 12, ${(0.56 * finisher.alpha).toFixed(2)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }
  }

  private drawRaftHull(
    team: Team,
    prowY: number,
    sternY: number,
    vy: number,
    shakeTimer: number,
    time: number
  ): void {
    const topWorld = Math.min(prowY, sternY);
    const x = this.wx(DEFAULT_RULES.deckLeft);
    const y = this.wy(topWorld) + (shakeTimer > 0 ? Math.sin(time * 85) * 2.5 : 0);
    drawTactileRaftHull(this.ctx, {
      x,
      y,
      cols: DEFAULT_RULES.cols,
      rows: DEFAULT_RULES.rows,
      cell: this.scale,
      team,
      time,
      vy,
      compact: false
    });
  }
}
