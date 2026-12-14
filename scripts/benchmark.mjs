#!/usr/bin/env node
import { BUDGET, COMPONENTS, DEFAULT_RULES, SOLDIER_TYPES } from '../src/config/rules.ts';
import { encodeRaftBuild, summarizeRaftBuild } from '../src/engine/buildCode.ts';
import { PRESETS } from '../src/engine/presets.ts';
import { RaftSimulation } from '../src/engine/simulation.ts';
import { validateRaftBuild } from '../src/engine/validation.ts';

// Deterministic PRNG (mulberry32) so every benchmark run is 100% reproducible
function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function mean(arr) {
  return arr.length === 0 ? 0 : arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stddev(arr) {
  if (arr.length === 0) return 0;
  const m = mean(arr);
  return Math.sqrt(mean(arr.map((x) => (x - m) ** 2)));
}

function pad(str, n) {
  return str.length >= n ? str : str + ' '.repeat(n - str.length);
}

// Solve symmetric zero-sum Nash equilibrium via Multiplicative Weights Update
// Payoff matrix M[i][j] in [-1, 1] (antisymmetric: M[i][j] = -M[j][i])
function solveNash(payoff, iters = 4000) {
  const n = payoff.length;
  const w = new Float64Array(n).fill(1 / n);
  const avg = new Float64Array(n);
  const eta = 0.08;

  for (let t = 0; t < iters; t++) {
    // Accumulate time-averaged strategy
    for (let i = 0; i < n; i++) avg[i] += w[i];

    // Expected payoff of each pure strategy against current mixed strategy w
    let sumW = 0;
    let maxVal = -Infinity;
    const u = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let val = 0;
      const row = payoff[i];
      for (let j = 0; j < n; j++) val += row[j] * w[j];
      u[i] = val;
      if (val > maxVal) maxVal = val;
    }
    for (let i = 0; i < n; i++) {
      w[i] *= Math.exp(eta * (u[i] - maxVal));
      sumW += w[i];
    }
    for (let i = 0; i < n; i++) w[i] /= sumW;
  }

  const dist = Array.from(avg, (x) => x / iters);
  const support = dist.filter((p) => p >= 0.01).length;
  let entropy = 0;
  for (const p of dist) {
    if (p > 1e-9) entropy -= p * Math.log(p);
  }
  const normEntropy = n > 1 ? entropy / Math.log(n) : 0;
  return { dist, support, normEntropy };
}

function countRps3Cycles(payoff) {
  const n = payoff.length;
  let cycles = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const ij = payoff[i][j];
        const jk = payoff[j][k];
        const ki = payoff[k][i];
        if ((ij > 0 && jk > 0 && ki > 0) || (ij < 0 && jk < 0 && ki < 0)) {
          cycles++;
        }
      }
    }
  }
  return cycles;
}

// Synthetic meta & anti-cheese formations (all valid <= 700g)
function buildSyntheticFormations() {
  return [
    {
      name: '[Spam] All Swordsmen',
      tag: 'mono',
      // 10x swordsman (700) = 700g
      deck: [
        { type: 'swordsman', col: 0, row: 0 },
        { type: 'swordsman', col: 1, row: 0 },
        { type: 'swordsman', col: 2, row: 0 },
        { type: 'swordsman', col: 3, row: 0 },
        { type: 'swordsman', col: 4, row: 0 },
        { type: 'swordsman', col: 0, row: 1 },
        { type: 'swordsman', col: 1, row: 1 },
        { type: 'swordsman', col: 2, row: 1 },
        { type: 'swordsman', col: 3, row: 1 },
        { type: 'swordsman', col: 4, row: 1 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [],
      ram: null
    },
    {
      name: '[Spam] All Archers',
      tag: 'mono',
      // 8x archer (640) + 3x rail (60) = 700g
      deck: [
        { type: 'archer', col: 0, row: 1 },
        { type: 'archer', col: 1, row: 1 },
        { type: 'archer', col: 2, row: 1 },
        { type: 'archer', col: 3, row: 1 },
        { type: 'archer', col: 4, row: 1 },
        { type: 'archer', col: 0, row: 2 },
        { type: 'archer', col: 2, row: 2 },
        { type: 'archer', col: 4, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'rear', index: 0 },
        { edge: 'rear', index: 2 },
        { edge: 'rear', index: 4 }
      ],
      ram: null
    },
    {
      name: '[Spam] All Shields',
      tag: 'mono',
      // 7x shield (630) + 2x barricade (60) = 690g
      deck: [
        { type: 'shield', col: 0, row: 0 },
        { type: 'shield', col: 1, row: 0 },
        { type: 'shield', col: 2, row: 0 },
        { type: 'shield', col: 3, row: 0 },
        { type: 'shield', col: 4, row: 0 },
        { type: 'shield', col: 1, row: 1 },
        { type: 'shield', col: 3, row: 1 },
        { type: 'barricade', col: 1, row: 2 },
        { type: 'barricade', col: 3, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [],
      ram: null
    },
    {
      name: '[Spam] All Knights',
      tag: 'mono',
      // 5x knight (550) + 1x ram (70) + 4x rail (80) = 700g
      deck: [
        { type: 'knight', col: 0, row: 0 },
        { type: 'knight', col: 1, row: 0 },
        { type: 'knight', col: 2, row: 0 },
        { type: 'knight', col: 3, row: 0 },
        { type: 'knight', col: 4, row: 0 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'left', index: 0 },
        { edge: 'right', index: 0 },
        { edge: 'rear', index: 1 },
        { edge: 'rear', index: 3 }
      ],
      ram: { col: 2 }
    },
    {
      name: '[Spam] All Bombers',
      tag: 'mono',
      // 5x bomber (600) + 3x barricade (90) = 690g
      deck: [
        { type: 'barricade', col: 0, row: 0 },
        { type: 'barricade', col: 2, row: 0 },
        { type: 'barricade', col: 4, row: 0 },
        { type: 'bomber', col: 0, row: 2 },
        { type: 'bomber', col: 1, row: 2 },
        { type: 'bomber', col: 2, row: 2 },
        { type: 'bomber', col: 3, row: 2 },
        { type: 'bomber', col: 4, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [],
      ram: null
    },
    {
      name: '[Spam] All Cannons',
      tag: 'mono',
      // 4x cannon (560) + 7x rail (140) = 700g
      deck: [
        { type: 'cannon', col: 0, row: 2 },
        { type: 'cannon', col: 1, row: 2 },
        { type: 'cannon', col: 3, row: 2 },
        { type: 'cannon', col: 4, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'left', index: 2 },
        { edge: 'right', index: 2 },
        { edge: 'rear', index: 0 },
        { edge: 'rear', index: 1 },
        { edge: 'rear', index: 2 },
        { edge: 'rear', index: 3 },
        { edge: 'rear', index: 4 }
      ],
      ram: null
    },
    {
      name: '[Spam] All Ninjas',
      tag: 'mono',
      // 7x ninja (700) = 700g
      deck: [
        { type: 'ninja', col: 0, row: 0 },
        { type: 'ninja', col: 1, row: 0 },
        { type: 'ninja', col: 2, row: 0 },
        { type: 'ninja', col: 3, row: 0 },
        { type: 'ninja', col: 4, row: 0 },
        { type: 'ninja', col: 1, row: 1 },
        { type: 'ninja', col: 3, row: 1 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [],
      ram: null
    },
    {
      name: '[Meta] Shadow Ambush',
      tag: 'meta',
      // 3x ninja (300) + 2x shield (180) + 1x knight (110) + 1x swordsman (70) + 2x rail (40) = 700g
      deck: [
        { type: 'ninja', col: 0, row: 0 },
        { type: 'shield', col: 1, row: 0 },
        { type: 'ninja', col: 2, row: 0 },
        { type: 'shield', col: 3, row: 0 },
        { type: 'ninja', col: 4, row: 0 },
        { type: 'knight', col: 1, row: 1 },
        { type: 'swordsman', col: 3, row: 1 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'rear', index: 1 },
        { edge: 'rear', index: 3 }
      ],
      ram: null
    },
    {
      name: '[Meta] Wall Turtle + Ram',
      tag: 'meta',
      // 1x ram (70) + 6x barricade (180) + 2x shield (180) + 2x bomber (240) + 1x rail (20) = 690g
      deck: [
        { type: 'barricade', col: 0, row: 0 },
        { type: 'shield', col: 1, row: 0 },
        { type: 'barricade', col: 2, row: 0 },
        { type: 'shield', col: 3, row: 0 },
        { type: 'barricade', col: 4, row: 0 },
        { type: 'barricade', col: 1, row: 1 },
        { type: 'barricade', col: 2, row: 1 },
        { type: 'barricade', col: 3, row: 1 },
        { type: 'bomber', col: 1, row: 2 },
        { type: 'bomber', col: 3, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [{ edge: 'rear', index: 2 }],
      ram: { col: 2 }
    },
    {
      name: '[Meta] Archer Volley',
      tag: 'meta',
      // 2x shield (180) + 5x archer (400) + 1x barricade (30) + 4x rail (80) = 690g
      deck: [
        { type: 'shield', col: 1, row: 0 },
        { type: 'barricade', col: 2, row: 0 },
        { type: 'shield', col: 3, row: 0 },
        { type: 'archer', col: 0, row: 2 },
        { type: 'archer', col: 1, row: 2 },
        { type: 'archer', col: 2, row: 2 },
        { type: 'archer', col: 3, row: 2 },
        { type: 'archer', col: 4, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'left', index: 2 },
        { edge: 'right', index: 2 },
        { edge: 'rear', index: 0 },
        { edge: 'rear', index: 4 }
      ],
      ram: null
    },
    {
      name: '[Meta] Knight + Sword Blitz',
      tag: 'meta',
      // 3x knight (330) + 4x swordsman (280) + 4x rail (80) = 690g
      deck: [
        { type: 'swordsman', col: 0, row: 0 },
        { type: 'knight', col: 1, row: 0 },
        { type: 'knight', col: 2, row: 0 },
        { type: 'knight', col: 3, row: 0 },
        { type: 'swordsman', col: 4, row: 0 },
        { type: 'swordsman', col: 1, row: 1 },
        { type: 'swordsman', col: 3, row: 1 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'left', index: 0 },
        { edge: 'right', index: 0 },
        { edge: 'rear', index: 1 },
        { edge: 'rear', index: 3 }
      ],
      ram: null
    },
    {
      name: '[Meta] Cannon + Bomber Siege',
      tag: 'meta',
      // 2x cannon (280) + 2x bomber (240) + 1x shield (90) + 4x rail (80) = 690g
      deck: [
        { type: 'shield', col: 2, row: 0 },
        { type: 'bomber', col: 1, row: 1 },
        { type: 'bomber', col: 3, row: 1 },
        { type: 'cannon', col: 1, row: 2 },
        { type: 'cannon', col: 3, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'left', index: 2 },
        { edge: 'right', index: 2 },
        { edge: 'rear', index: 1 },
        { edge: 'rear', index: 3 }
      ],
      ram: null
    },
    {
      name: '[Meta] Flank Stack',
      tag: 'meta',
      // 2x knight (220) + 2x swordsman (140) + 1x shield (90) + 1x cannon (140) + 1x ram (70) + 2x rail (40) = 700g
      deck: [
        { type: 'shield', col: 3, row: 0 },
        { type: 'knight', col: 4, row: 0 },
        { type: 'knight', col: 2, row: 0 },
        { type: 'swordsman', col: 3, row: 1 },
        { type: 'swordsman', col: 4, row: 1 },
        { type: 'cannon', col: 0, row: 2 },
        { type: 'cabin', col: 0, row: 3 }
      ],
      rails: [
        { edge: 'left', index: 2 },
        { edge: 'rear', index: 0 }
      ],
      ram: { col: 3 }
    },
    {
      name: '[Meta] Balanced Skirmish',
      tag: 'meta',
      // 1x ram (70) + 1x shield (90) + 1x knight (110) + 2x swordsman (140) + 2x archer (160) + 1x barricade (30) + 5x rail (100) = 700g
      deck: [
        { type: 'swordsman', col: 0, row: 0 },
        { type: 'shield', col: 2, row: 0 },
        { type: 'knight', col: 3, row: 0 },
        { type: 'swordsman', col: 4, row: 0 },
        { type: 'barricade', col: 1, row: 1 },
        { type: 'archer', col: 0, row: 2 },
        { type: 'archer', col: 4, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { edge: 'left', index: 1 },
        { edge: 'right', index: 1 },
        { edge: 'rear', index: 0 },
        { edge: 'rear', index: 2 },
        { edge: 'rear', index: 4 }
      ],
      ram: { col: 2 }
    }
  ];
}

// Run a single match and collect rich telemetry (optional event tracking)
function runMatch(build0, build1, trackTelemetry = false) {
  const sim = new RaftSimulation(build0, build1, { recordVisuals: trackTelemetry });
  let hadMelee = false;
  let meleeBoarded = false;
  let strandedBoarder = false;
  let meleeContactSamples = 0;
  let meleeStuckSamples = 0;
  const timeline = []; // sampled every 0.5s: { t, score0, score1 }
  const eventCounts = {
    shield_block: 0,
    charge: 0,
    rail_hit: 0,
    rail_break: 0,
    barricade_break: 0,
    bomb_explode: 0,
    cannon_hit: 0,
    ko: 0,
    splash: 0
  };

  if (trackTelemetry) {
    for (const s of sim.soldiers) {
      if (COMPONENTS[s.type].category === 'melee') hadMelee = true;
    }
    while (sim.status === 'running') {
      sim.step();

      if (sim.tick % 6 === 0) {
        for (const s of sim.soldiers) {
          if (s.state !== 'active') continue;
          const isMelee = COMPONENTS[s.type].category === 'melee';
          if (isMelee && s.supportRaft !== null && s.supportRaft !== s.team) {
            meleeBoarded = true;
            if (sim.phase === 'retreat') strandedBoarder = true;
          }
          if (isMelee && sim.phase === 'contact' && s.panicTimer <= 0 && s.attackFlash <= 0) {
            meleeContactSamples++;
            const spd = Math.hypot(s.vx, s.vy);
            if (spd < 0.35) meleeStuckSamples++;
          }
        }
      }

      if (sim.tick % 30 === 0) {
        const c0 = sim.structures.find((st) => st.team === 0 && st.type === 'cabin');
        const c1 = sim.structures.find((st) => st.team === 1 && st.type === 'cabin');
        let g0 = 0;
        let g1 = 0;
        for (const s of sim.soldiers) {
          if (s.state !== 'active') continue;
          const val = COMPONENTS[s.type].cost * (s.hp / s.maxHp);
          if (s.team === 0) g0 += val;
          else g1 += val;
        }
        timeline.push({
          t: sim.time,
          s0: (c0?.hp ?? 0) + g0,
          s1: (c1?.hp ?? 0) + g1
        });
      }

      for (const ev of sim.events) {
        if (ev.type in eventCounts) eventCounts[ev.type]++;
      }
    }
  }

  const res = sim.runToCompletion();
  let midComeback = null; // true = behind at midpoint won, false = ahead won, null = tied/draw
  if (trackTelemetry && timeline.length >= 2 && (res.winner === 'team0' || res.winner === 'team1')) {
    const mid = timeline[Math.floor(timeline.length / 2)];
    if (Math.abs(mid.s0 - mid.s1) > 15) {
      const midLeader = mid.s0 > mid.s1 ? 'team0' : 'team1';
      midComeback = midLeader !== res.winner;
    }
  }
  return {
    res,
    hadMelee,
    meleeBoarded,
    strandedBoarder,
    meleeContactSamples,
    meleeStuckSamples,
    midComeback,
    eventCounts
  };
}

function runRoundRobin(builds, trackTelemetry = false) {
  const n = builds.length;
  const wins = new Array(n).fill(0);
  const losses = new Array(n).fill(0);
  const draws = new Array(n).fill(0);
  const payoff = Array.from({ length: n }, () => new Array(n).fill(0));

  let mirroredDraws = 0;
  let distinctCount = 0;
  let distinctDraws = 0;
  let cabinKOs = 0;
  let timeouts = 0;

  const durations = [];
  const winnerCabinHps = [];
  const winnerSurvivors = [];
  const collisionsList = [];
  const splashesList = [];
  let meleeBattles = 0;
  let boardedBattles = 0;
  let strandedBattles = 0;
  let totalMeleeSamples = 0;
  let totalStuckSamples = 0;
  let comebackEligible = 0;
  let comebacks = 0;
  const totalEvents = {
    shield_block: 0,
    charge: 0,
    rail_hit: 0,
    rail_break: 0,
    barricade_break: 0,
    bomb_explode: 0,
    cannon_hit: 0,
    ko: 0,
    splash: 0
  };

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const m = runMatch(builds[i], builds[j], trackTelemetry && i !== j);
      const { res, hadMelee, meleeBoarded, strandedBoarder, meleeContactSamples, meleeStuckSamples, midComeback, eventCounts } = m;
      if (i === j) {
        if (res.winner === 'draw') mirroredDraws++;
        continue;
      }

      distinctCount++;
      durations.push(res.duration);
      collisionsList.push(res.collisions);
      splashesList.push(res.overboardCount[0] + res.overboardCount[1]);

      const isTimeout = res.ticks >= DEFAULT_RULES.maxTicks;
      if (isTimeout) timeouts++;
      else if (res.winner !== 'draw') cabinKOs++;

      if (res.winner === 'team0') {
        wins[i]++;
        losses[j]++;
        payoff[i][j] += 0.5;
        payoff[j][i] -= 0.5;
        winnerCabinHps.push(res.cabinHp[0]);
        winnerSurvivors.push(res.aliveSoldiers[0]);
      } else if (res.winner === 'team1') {
        losses[i]++;
        wins[j]++;
        payoff[i][j] -= 0.5;
        payoff[j][i] += 0.5;
        winnerCabinHps.push(res.cabinHp[1]);
        winnerSurvivors.push(res.aliveSoldiers[1]);
      } else {
        draws[i]++;
        draws[j]++;
        distinctDraws++;
      }

      if (trackTelemetry) {
        if (hadMelee) {
          meleeBattles++;
          if (meleeBoarded) boardedBattles++;
          if (strandedBoarder) strandedBattles++;
        }
        totalMeleeSamples += meleeContactSamples;
        totalStuckSamples += meleeStuckSamples;
        if (midComeback !== null) {
          comebackEligible++;
          if (midComeback) comebacks++;
        }
        for (const k of Object.keys(totalEvents)) totalEvents[k] += eventCounts[k];
      }
    }
  }

  const totalPerBuild = (n - 1) * 2;
  const winRates = wins.map((w, idx) => ((w + 0.5 * draws[idx]) / totalPerBuild) * 100);
  const nash = solveNash(payoff);
  const rpsCycles = countRps3Cycles(payoff);

  durations.sort((a, b) => a - b);
  winnerCabinHps.sort((a, b) => a - b);
  winnerSurvivors.sort((a, b) => a - b);
  collisionsList.sort((a, b) => a - b);
  splashesList.sort((a, b) => a - b);

  return {
    wins,
    losses,
    draws,
    winRates,
    payoff,
    nash,
    rpsCycles,
    mirroredRate: (mirroredDraws / n) * 100,
    distinctCount,
    distinctDrawRate: (distinctDraws / distinctCount) * 100,
    cabinKoRate: (cabinKOs / distinctCount) * 100,
    timeoutRate: (timeouts / distinctCount) * 100,
    durations,
    winnerCabinHps,
    winnerSurvivors,
    collisionsList,
    splashesList,
    meleeBattles,
    boardedBattles,
    strandedBattles,
    gridlockRate: totalMeleeSamples > 0 ? (totalStuckSamples / totalMeleeSamples) * 100 : 0,
    comebackRate: comebackEligible > 0 ? (comebacks / comebackEligible) * 100 : 0,
    comebacks,
    comebackEligible,
    totalEvents
  };
}

function evalBuildVsPool(build, pool) {
  let score = 0;
  const total = pool.length * 2;
  for (const opp of pool) {
    const r0 = new RaftSimulation(build, opp, { recordVisuals: false }).runToCompletion();
    if (r0.winner === 'team0') score += 1;
    else if (r0.winner === 'draw') score += 0.5;
    const r1 = new RaftSimulation(opp, build, { recordVisuals: false }).runToCompletion();
    if (r1.winner === 'team1') score += 1;
    else if (r1.winner === 'draw') score += 0.5;
  }
  return (score / total) * 100;
}

function scrambleFormation(build, rng) {
  // Keep exact same deck components, rails, ram, but invert/scramble positions poorly:
  // Put cabin on row 0, ranged units in front rows, melee in rear rows
  const items = build.deck.map((it) => ({ ...it }));
  const cabin = items.find((i) => i.type === 'cabin');
  const others = items.filter((i) => i.type !== 'cabin');
  // Sort so ranged go front (row 0), melee go back (row 3)
  others.sort((a, b) => {
    const ca = COMPONENTS[a.type].category === 'ranged' ? 0 : COMPONENTS[a.type].category === 'structure' ? 1 : 2;
    const cb = COMPONENTS[b.type].category === 'ranged' ? 0 : COMPONENTS[b.type].category === 'structure' ? 1 : 2;
    return ca - cb || rng() - 0.5;
  });

  const cells = [];
  for (let r = 0; r < DEFAULT_RULES.rows; r++) {
    for (let c = 0; c < DEFAULT_RULES.cols; c++) cells.push({ col: c, row: r });
  }
  const newDeck = [];
  if (cabin) {
    newDeck.push({ type: 'cabin', col: 2, row: 0 });
  }
  const used = new Set(['2,0']);
  for (const it of others) {
    const cell = cells.find((p) => !used.has(`${p.col},${p.row}`));
    if (!cell) break;
    used.add(`${cell.col},${cell.row}`);
    newDeck.push({ type: it.type, col: cell.col, row: cell.row });
  }
  return { name: `Scrambled ${build.name}`, deck: newDeck, rails: [], ram: build.ram ? { ...build.ram } : null };
}

function runAblationTests(pool, rng) {
  // 1. Rails ablation (Artillery Fortress, Heavy Phalanx)
  const railTargets = [PRESETS[2], PRESETS[4]];
  const railDeltas = railTargets.map((b) => {
    const base = evalBuildVsPool(b, pool);
    const ablated = evalBuildVsPool({ ...b, rails: [] }, pool);
    return { name: b.name, base, ablated, delta: base - ablated };
  });

  // 2. Ram ablation (Boarding Rush, Battering Ram, Storm Raiders, Admiral's Flagship)
  const ramTargets = [PRESETS[0], PRESETS[1], PRESETS[6], PRESETS[7]];
  const ramDeltas = ramTargets.map((b) => {
    const base = evalBuildVsPool(b, pool);
    const ablated = evalBuildVsPool({ ...b, ram: null }, pool);
    return { name: b.name, base, ablated, delta: base - ablated };
  });

  // 3. Barricade ablation (Blast Trap, Corner Citadel)
  const wallTargets = [PRESETS[3], PRESETS[5]];
  const wallDeltas = wallTargets.map((b) => {
    const base = evalBuildVsPool(b, pool);
    const ablated = evalBuildVsPool({ ...b, deck: b.deck.filter((d) => d.type !== 'barricade') }, pool);
    return { name: b.name, base, ablated, delta: base - ablated };
  });

  // 4. Formation sensitivity (4 diverse presets vs scrambled same-component builds)
  const formTargets = [PRESETS[0], PRESETS[2], PRESETS[3], PRESETS[4]];
  const formDeltas = formTargets.map((b) => {
    const base = evalBuildVsPool(b, pool);
    const scrambled = scrambleFormation(b, rng);
    const ablated = evalBuildVsPool(scrambled, pool);
    return { name: b.name, base, ablated, delta: base - ablated };
  });

  return { railDeltas, ramDeltas, wallDeltas, formDeltas };
}

// Seeded evolutionary exploit finder against the core preset pool
function generateRandomBuild(rng) {
  const deck = [{ type: 'cabin', col: Math.floor(rng() * 5), row: 2 + Math.floor(rng() * 2) }];
  const used = new Set([`${deck[0].col},${deck[0].row}`]);
  const rails = [];
  const usedRails = new Set();
  let ram = null;
  let spent = 0;

  if (rng() < 0.35 && spent + COMPONENTS.ram.cost <= BUDGET) {
    ram = { col: Math.floor(rng() * 5) };
    spent += COMPONENTS.ram.cost;
  }

  const unitPool = [...SOLDIER_TYPES, 'barricade'];
  for (let tries = 0; tries < 40 && spent < BUDGET - 20; tries++) {
    if (rng() < 0.22 && spent + COMPONENTS.rail.cost <= BUDGET) {
      const edges = ['left', 'right', 'rear'];
      const edge = edges[Math.floor(rng() * edges.length)];
      const maxIdx = edge === 'rear' ? 4 : 3;
      const index = Math.floor(rng() * (maxIdx + 1));
      const rk = `${edge}:${index}`;
      if (!usedRails.has(rk)) {
        usedRails.add(rk);
        rails.push({ edge, index });
        spent += COMPONENTS.rail.cost;
      }
      continue;
    }

    const type = unitPool[Math.floor(rng() * unitPool.length)];
    const cost = COMPONENTS[type].cost;
    if (spent + cost > BUDGET) continue;
    const col = Math.floor(rng() * 5);
    const row = Math.floor(rng() * 4);
    const key = `${col},${row}`;
    if (used.has(key)) continue;

    // Avoid blocking all 5 prow tiles with barricades
    if (type === 'barricade' && row === 0) {
      const prowWalls = deck.filter((d) => d.type === 'barricade' && d.row === 0).length;
      if (prowWalls >= 4) continue;
    }

    used.add(key);
    deck.push({ type, col, row });
    spent += cost;
  }

  return { name: 'Evolved', deck, rails, ram };
}

function mutateBuild(parent, rng) {
  const deck = parent.deck.map((d) => ({ ...d }));
  const rails = parent.rails.map((r) => ({ ...r }));
  let ram = parent.ram ? { ...parent.ram } : null;

  // Drop 1-2 random non-cabin items to free budget
  const drops = 1 + Math.floor(rng() * 2);
  for (let k = 0; k < drops; k++) {
    const nonCabinIdx = deck.map((d, i) => (d.type !== 'cabin' ? i : -1)).filter((i) => i >= 0);
    if (nonCabinIdx.length > 0 && rng() < 0.8) {
      const idx = nonCabinIdx[Math.floor(rng() * nonCabinIdx.length)];
      deck.splice(idx, 1);
    } else if (rails.length > 0 && rng() < 0.5) {
      rails.splice(Math.floor(rng() * rails.length), 1);
    } else if (ram) {
      ram = null;
    }
  }

  // Optionally move 1 unit
  if (deck.length > 1 && rng() < 0.5) {
    const idx = Math.floor(rng() * deck.length);
    const col = Math.floor(rng() * 5);
    const row = Math.floor(rng() * 4);
    if (!deck.some((d) => d.col === col && d.row === row)) {
      deck[idx].col = col;
      deck[idx].row = row;
    }
  }

  // Refill budget
  const used = new Set(deck.map((d) => `${d.col},${d.row}`));
  const usedRails = new Set(rails.map((r) => `${r.edge}:${r.index}`));
  let spent =
    deck.reduce((s, d) => s + COMPONENTS[d.type].cost, 0) +
    rails.length * COMPONENTS.rail.cost +
    (ram ? COMPONENTS.ram.cost : 0);

  if (!ram && rng() < 0.2 && spent + COMPONENTS.ram.cost <= BUDGET) {
    ram = { col: Math.floor(rng() * 5) };
    spent += COMPONENTS.ram.cost;
  }

  const unitPool = [...SOLDIER_TYPES, 'barricade'];
  for (let tries = 0; tries < 25 && spent <= BUDGET - 20; tries++) {
    if (rng() < 0.2 && spent + COMPONENTS.rail.cost <= BUDGET) {
      const edges = ['left', 'right', 'rear'];
      const edge = edges[Math.floor(rng() * edges.length)];
      const maxIdx = edge === 'rear' ? 4 : 3;
      const index = Math.floor(rng() * (maxIdx + 1));
      const rk = `${edge}:${index}`;
      if (!usedRails.has(rk)) {
        usedRails.add(rk);
        rails.push({ edge, index });
        spent += COMPONENTS.rail.cost;
      }
      continue;
    }
    const type = unitPool[Math.floor(rng() * unitPool.length)];
    const cost = COMPONENTS[type].cost;
    if (spent + cost > BUDGET) continue;
    const col = Math.floor(rng() * 5);
    const row = Math.floor(rng() * 4);
    const key = `${col},${row}`;
    if (used.has(key)) continue;
    used.add(key);
    deck.push({ type, col, row });
    spent += cost;
  }

  const candidate = { name: 'Evolved', deck, rails, ram };
  return validateRaftBuild(candidate).valid ? candidate : parent;
}

function runExploitSearch(pool, rng, generations = 5, popSize = 18) {
  let pop = [
    ...pool.map((p) => ({ name: p.name, deck: p.deck.map((d) => ({ ...d })), rails: p.rails.map((r) => ({ ...r })), ram: p.ram ? { ...p.ram } : null })),
    ...Array.from({ length: Math.max(4, popSize - pool.length) }, () => generateRandomBuild(rng))
  ];

  let best = { wr: -1, build: pop[0] };
  for (let g = 0; g < generations; g++) {
    const scored = pop.map((b) => ({ build: b, wr: evalBuildVsPool(b, pool) }));
    scored.sort((a, b) => b.wr - a.wr);
    if (scored[0].wr > best.wr) best = scored[0];

    const elites = scored.slice(0, 6).map((s) => s.build);
    const nextPop = [...elites];
    while (nextPop.length < popSize) {
      const parent = elites[Math.floor(rng() * elites.length)];
      nextPop.push(rng() < 0.85 ? mutateBuild(parent, rng) : generateRandomBuild(rng));
    }
    pop = nextPop;
  }
  return best;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const skipExploit = args.has('--fast');
  const rng = makeRng(20261212);
  const t0 = performance.now();

  const synthetic = buildSyntheticFormations();
  const allBuilds = [
    ...PRESETS.map((p) => ({
      name: p.name,
      tag: 'preset',
      allowOverBudget: Boolean(p.allowOverBudget),
      deck: p.deck,
      rails: p.rails,
      ram: p.ram
    })),
    ...synthetic
  ];

  for (const b of allBuilds) {
    const v = validateRaftBuild(b, DEFAULT_RULES, { ignoreBudget: Boolean(b.allowOverBudget) });
    if (!v.valid) {
      console.error(`Build "${b.name}" INVALID:`, v.errors);
      process.exitCode = 1;
      return;
    }
  }

  // 1. Core 8 presets round-robin
  const core = runRoundRobin(PRESETS, false);

  // 2. Expanded 20-build round-robin with full telemetry
  const meta = runRoundRobin(allBuilds, true);

  // 3. Ablation & formation value tests
  const ablations = runAblationTests(PRESETS, rng);

  // 4. Exploit finder
  const exploit = skipExploit ? null : runExploitSearch(PRESETS, rng);

  const elapsedSec = ((performance.now() - t0) / 1000).toFixed(2);

  // --- Output Report ---
  console.log('======================================================================');
  console.log('  TINY RAFT BATTLE — PARAMETER-FREE BENCHMARK SCORECARD');
  console.log('======================================================================\n');

  console.log('1. CORE PRESETS ROUND-ROBIN (8x8 = 64 battles)');
  console.log('   Preset                    | W  | L  | D  | WinRate | Nash Wt');
  console.log('   ------------------------------------------------------------');
  for (let i = 0; i < PRESETS.length; i++) {
    console.log(
      `   ${pad(PRESETS[i].name, 25)} | ${pad(String(core.wins[i]), 2)} | ${pad(String(core.losses[i]), 2)} | ${pad(String(core.draws[i]), 2)} | ${pad(core.winRates[i].toFixed(1) + '%', 7)} | ${(core.nash.dist[i] * 100).toFixed(1)}%`
    );
  }
  const coreMin = Math.min(...core.winRates);
  const coreMax = Math.max(...core.winRates);
  console.log(
    `\n   Invariants & Meta: MirrorDraw=${core.mirroredRate.toFixed(0)}% | Min=${coreMin.toFixed(1)}% | Max=${coreMax.toFixed(1)}% | StdDev=${stddev(core.winRates).toFixed(1)}%`
  );
  console.log(
    `   Counterplay:       NashSupport=${core.nash.support}/${PRESETS.length} (entropy=${core.nash.normEntropy.toFixed(3)}) | RPS 3-cycles=${core.rpsCycles}`
  );

  console.log('\n2. EXPANDED META & ANTI-CHEESE POOL (20x20 = 400 battles)');
  const ranked = allBuilds
    .map((b, i) => ({ name: b.name, tag: b.tag, wr: meta.winRates[i], nash: meta.nash.dist[i], build: b }))
    .sort((a, b) => b.wr - a.wr);

  console.log('   Rank | Build                      | WinRate | Nash Wt');
  console.log('   ------------------------------------------------------');
  ranked.forEach((r, idx) => {
    console.log(
      `   ${pad(String(idx + 1), 4)} | ${pad(r.name, 26)} | ${pad(r.wr.toFixed(1) + '%', 7)} | ${(r.nash * 100).toFixed(1)}%`
    );
  });

  const monoWrs = ranked.filter((r) => r.tag === 'mono').map((r) => r.wr);
  const topHalf = ranked.slice(0, Math.floor(ranked.length / 2));
  const usedComponents = new Set();
  for (const r of topHalf) {
    for (const d of r.build.deck) if (d.type !== 'cabin') usedComponents.add(d.type);
    if (r.build.rails.length > 0) usedComponents.add('rail');
    if (r.build.ram) usedComponents.add('ram');
  }
  const all9 = [...SOLDIER_TYPES, 'barricade', 'rail', 'ram'];
  const missingComp = all9.filter((c) => !usedComponents.has(c));

  console.log(
    `\n   Meta Summary:      Min=${Math.min(...meta.winRates).toFixed(1)}% | Max=${Math.max(...meta.winRates).toFixed(1)}% | StdDev=${stddev(meta.winRates).toFixed(1)}% | MaxMonoSpam=${Math.max(...monoWrs).toFixed(1)}%`
  );
  console.log(
    `   Nash & Diversity:  NashSupport=${meta.nash.support}/${allBuilds.length} (entropy=${meta.nash.normEntropy.toFixed(3)}) | RPS 3-cycles=${meta.rpsCycles}`
  );
  console.log(
    `   Top-Half Comp Cov: ${usedComponents.size}/9${missingComp.length > 0 ? ` (MISSING: ${missingComp.join(', ')})` : ' (all 9 represented)'}`
  );

  console.log('\n3. PACING, CLOSENESS & MECHANICS DISTRIBUTIONS (380 distinct battles)');
  console.log(
    `   Duration (s):      p10=${quantile(meta.durations, 0.1).toFixed(1)} | median=${quantile(meta.durations, 0.5).toFixed(1)} | p90=${quantile(meta.durations, 0.9).toFixed(1)}`
  );
  console.log(
    `   Outcomes:          CabinKO=${meta.cabinKoRate.toFixed(1)}% | Timeout=${meta.timeoutRate.toFixed(1)}% | Draw=${meta.distinctDrawRate.toFixed(1)}%`
  );
  console.log(
    `   Winner Cabin HP:   p10=${quantile(meta.winnerCabinHps, 0.1).toFixed(0)} | median=${quantile(meta.winnerCabinHps, 0.5).toFixed(0)} | p90=${quantile(meta.winnerCabinHps, 0.9).toFixed(0)} (of 300)`
  );
  console.log(
    `   Collisions/battle: mean=${mean(meta.collisionsList).toFixed(2)} | median=${quantile(meta.collisionsList, 0.5).toFixed(1)}`
  );
  console.log(
    `   Splashes/battle:   mean=${mean(meta.splashesList).toFixed(2)} | median=${quantile(meta.splashesList, 0.5).toFixed(1)}`
  );
  const boardRate = meta.meleeBattles > 0 ? (meta.boardedBattles / meta.meleeBattles) * 100 : 0;
  const strandRate = meta.meleeBattles > 0 ? (meta.strandedBattles / meta.meleeBattles) * 100 : 0;
  const totalElims = meta.totalEvents.ko + meta.totalEvents.splash;
  const splashShare = totalElims > 0 ? (meta.totalEvents.splash / totalElims) * 100 : 0;
  console.log(
    `   Boarding & Strand: boarded=${boardRate.toFixed(1)}% | behind-enemy-lines on retreat=${strandRate.toFixed(1)}%`
  );
  console.log(
    `   Fun / Drama:       MidComeback=${meta.comebackRate.toFixed(1)}% (${meta.comebacks}/${meta.comebackEligible}) | SplashKOShare=${splashShare.toFixed(1)}% | Gridlock=${meta.gridlockRate.toFixed(1)}% | WinSurv=${mean(meta.winnerSurvivors).toFixed(2)}`
  );
  console.log(
    `   Mechanic Events:   shield_block=${meta.totalEvents.shield_block} | charge=${meta.totalEvents.charge} | rail_hit=${meta.totalEvents.rail_hit} | rail_break=${meta.totalEvents.rail_break} | wall_break=${meta.totalEvents.barricade_break} | bomb=${meta.totalEvents.bomb_explode} | cannon=${meta.totalEvents.cannon_hit}`
  );

  console.log('\n4. ABLATION & FORMATION VALUE (avg delta WR vs 8 core presets; want > 0)');
  const fmtDelta = (label, list) => {
    const avg = mean(list.map((x) => x.delta));
    const detail = list.map((x) => `${x.name}:${x.delta >= 0 ? '+' : ''}${x.delta.toFixed(1)}%`).join(', ');
    console.log(`   ${pad(label, 14)} avg=${avg >= 0 ? '+' : ''}${avg.toFixed(1)}%  (${detail})`);
  };
  fmtDelta('Rails', ablations.railDeltas);
  fmtDelta('Ram', ablations.ramDeltas);
  fmtDelta('Barricades', ablations.wallDeltas);
  fmtDelta('Formation', ablations.formDeltas);

  if (exploit) {
    const sum = summarizeRaftBuild(exploit.build);
    console.log('\n5. BEST-RESPONSE EXPLOIT SEARCH (vs 8 core presets)');
    console.log(`   Strongest Found:   ${exploit.wr.toFixed(1)}% WR (${sum.spent}g — ${sum.summaryText})`);
    console.log(`   Build Code:        ${encodeRaftBuild(exploit.build)}`);
  }

  console.log(`\nCompleted in ${elapsedSec}s.`);
}

main();
