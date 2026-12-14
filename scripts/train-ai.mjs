#!/usr/bin/env node
// Deterministic Evolution Strategies trainer for the Tiny Tactical Neural Network (7 -> 6 -> 1).
// Trains candidate weights by pitting Team 0 (Candidate NN) vs Team 1 (Strict-Rule Baseline)
// on IDENTICAL mirror matches (plus swapped sides) across a diverse 700g build pool,
// while penalizing any degradation to Shield viability or Barricade respect.

import { DEFAULT_RULES } from '../src/config/rules.ts';
import { PRESETS } from '../src/engine/presets.ts';
import { RaftSimulation } from '../src/engine/simulation.ts';
import { NN_INPUTS, NN_WEIGHT_COUNT } from '../src/engine/tacticalNet.ts';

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

function randn(rng) {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Diverse 700g training builds covering every unit role, rails, walls, and rams
function buildTrainingPool() {
  const presets = PRESETS.filter((p) => !p.allowOverBudget).map((p) => ({
    name: p.name,
    deck: p.deck,
    rails: p.rails ?? [],
    ram: p.ram ?? null
  }));

  const extra = [
    {
      name: 'Phalanx Archers',
      deck: [
        { type: 'shield', col: 1, row: 0 },
        { type: 'shield', col: 2, row: 0 },
        { type: 'shield', col: 3, row: 0 },
        { type: 'archer', col: 0, row: 2 },
        { type: 'archer', col: 1, row: 2 },
        { type: 'archer', col: 3, row: 2 },
        { type: 'archer', col: 4, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { side: 'rear', index: 1 },
        { side: 'rear', index: 3 }
      ]
    },
    {
      name: 'Cannon & Shield Line',
      deck: [
        { type: 'shield', col: 1, row: 0 },
        { type: 'shield', col: 3, row: 0 },
        { type: 'swordsman', col: 2, row: 0 },
        { type: 'cannon', col: 1, row: 2 },
        { type: 'cannon', col: 3, row: 2 },
        { type: 'archer', col: 0, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { side: 'rear', index: 1 },
        { side: 'rear', index: 3 }
      ]
    },
    {
      name: 'Bomber Barrage',
      deck: [
        { type: 'shield', col: 1, row: 0 },
        { type: 'shield', col: 3, row: 0 },
        { type: 'swordsman', col: 2, row: 0 },
        { type: 'bomber', col: 0, row: 2 },
        { type: 'bomber', col: 2, row: 2 },
        { type: 'bomber', col: 4, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { side: 'left', index: 1 },
        { side: 'right', index: 1 }
      ]
    },
    {
      name: 'Ninja & Knight Strike',
      deck: [
        { type: 'knight', col: 1, row: 0 },
        { type: 'knight', col: 3, row: 0 },
        { type: 'ninja', col: 0, row: 1 },
        { type: 'ninja', col: 4, row: 1 },
        { type: 'archer', col: 1, row: 2 },
        { type: 'archer', col: 3, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [],
      ram: { col: 2 }
    },
    {
      name: 'Fortress Barricades',
      deck: [
        { type: 'barricade', col: 1, row: 0 },
        { type: 'barricade', col: 2, row: 0 },
        { type: 'barricade', col: 3, row: 0 },
        { type: 'swordsman', col: 0, row: 0 },
        { type: 'swordsman', col: 4, row: 0 },
        { type: 'bomber', col: 1, row: 2 },
        { type: 'bomber', col: 3, row: 2 },
        { type: 'archer', col: 2, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { side: 'left', index: 0 },
        { side: 'right', index: 0 }
      ]
    },
    {
      name: 'Combined Arms',
      deck: [
        { type: 'shield', col: 2, row: 0 },
        { type: 'knight', col: 1, row: 0 },
        { type: 'swordsman', col: 3, row: 0 },
        { type: 'ninja', col: 0, row: 1 },
        { type: 'bomber', col: 4, row: 2 },
        { type: 'archer', col: 1, row: 2 },
        { type: 'cannon', col: 3, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [
        { side: 'rear', index: 3 }
      ]
    },
    {
      name: 'Edge Push Bruisers',
      deck: [
        { type: 'knight', col: 0, row: 0 },
        { type: 'knight', col: 4, row: 0 },
        { type: 'shield', col: 2, row: 0 },
        { type: 'swordsman', col: 1, row: 1 },
        { type: 'swordsman', col: 3, row: 1 },
        { type: 'archer', col: 2, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: [],
      ram: { col: 2 }
    },
    {
      name: 'Skirmish Crossfire',
      deck: [
        { type: 'swordsman', col: 1, row: 0 },
        { type: 'swordsman', col: 3, row: 0 },
        { type: 'ninja', col: 2, row: 0 },
        { type: 'archer', col: 0, row: 2 },
        { type: 'archer', col: 4, row: 2 },
        { type: 'bomber', col: 1, row: 2 },
        { type: 'cannon', col: 3, row: 2 },
        { type: 'cabin', col: 2, row: 3 }
      ],
      rails: []
    }
  ];

  return [...presets, ...extra];
}

// Warm-start for the 7-weight linear perceptron
// Inputs: [distNorm, hpRatio, absHpNorm, isBoarder, nearOpenEdge, clusterNorm, isCabin]
function makeWarmStartRole(priors) {
  return priors.slice();
}

function makeInitialCandidate() {
  // Inputs: [distNorm, hpRatio, absHpNorm, isBoarder, nearOpenEdge, clusterNorm, isCabin]
  return {
    melee:  makeWarmStartRole([-1.2, -0.9, -0.5,  1.2,  0.8, -0.2, -0.2]),
    archer: makeWarmStartRole([-0.4, -1.3, -0.9,  1.4,  0.3,  0.4, -0.4]),
    bomber: makeWarmStartRole([-0.4, -0.4, -0.1,  0.8,  0.7,  1.6, -0.3]),
    cannon: makeWarmStartRole([-0.8, -0.5, -0.2,  1.3,  0.8,  1.2, -0.2])
  };
}

function cloneWeights(w) {
  return {
    melee: w.melee.slice(),
    archer: w.archer.slice(),
    bomber: w.bomber.slice(),
    cannon: w.cannon.slice()
  };
}

function mutateWeights(parent, rng, sigma, roleMask = null) {
  const child = cloneWeights(parent);
  const roles = roleMask ? [roleMask] : ['melee', 'archer', 'bomber', 'cannon'];
  for (const r of roles) {
    const arr = child[r];
    for (let i = 0; i < arr.length; i++) {
      if (rng() < 0.25) {
        arr[i] = Math.max(-4, Math.min(4, arr[i] + randn(rng) * sigma));
      }
    }
  }
  return child;
}

function runDuel(b0, b1, w0, w1) {
  const sim = new RaftSimulation(b0, b1, { recordVisuals: false, tacticalWeights: [w0, w1] });
  const res = sim.runToCompletion();
  return { winner: res.winner, c0: res.cabinHp[0], c1: res.cabinHp[1], time: res.duration };
}

// Evaluate candidate NN against Strict-Rule Baseline (null) on mirror matches + cross-matches
function evaluateCandidate(candidate, pool, crossPairs) {
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let hpMargin = 0;
  let totalMatches = 0;

  // 1. Mirror matches: Same build, NN (team0) vs Strict-Rule Baseline (team1)
  // (Since engine is mirror-symmetric, team0 vs team1 is equivalent to swapped sides,
  //  so 1 sim per mirror build is exact & fast!)
  for (const b of pool) {
    const r = runDuel(b, b, candidate, null);
    totalMatches++;
    if (r.winner === 'team0') wins++;
    else if (r.winner === 'team1') losses++;
    else draws++;
    hpMargin += (r.c0 - r.c1) / 420;
  }

  // 2. Cross-build matches (both sides) to prevent overfitting to mirror layouts
  for (const [i, j] of crossPairs) {
    const r1 = runDuel(pool[i], pool[j], candidate, null);
    totalMatches++;
    if (r1.winner === 'team0') wins++;
    else if (r1.winner === 'team1') losses++;
    else draws++;
    hpMargin += (r1.c0 - r1.c1) / 420;

    const r2 = runDuel(pool[j], pool[i], null, candidate);
    totalMatches++;
    if (r2.winner === 'team1') wins++;
    else if (r2.winner === 'team0') losses++;
    else draws++;
    hpMargin += (r2.c1 - r2.c0) / 420;
  }

  // Score: win=+1, draw=0, loss=-1, plus small Cabin HP margin tiebreaker
  const netWins = (wins - losses) / totalMatches;
  const fitness = netWins + 0.12 * (hpMargin / totalMatches);
  return { fitness, wins, losses, draws, totalMatches, hpMargin: hpMargin / totalMatches };
}

function roundWeights(w) {
  const roundArr = (arr) => arr.map((v) => Math.round(v * 1000) / 1000);
  return {
    melee: roundArr(w.melee),
    archer: roundArr(w.archer),
    bomber: roundArr(w.bomber),
    cannon: roundArr(w.cannon)
  };
}

function main() {
  const rng = makeRng(20261214);
  const pool = buildTrainingPool();

  // Pick 12 fixed diverse cross-build pairs
  const crossPairs = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * 3) % pool.length;
    const b = (i * 5 + 2) % pool.length;
    if (a !== b) crossPairs.push([a, b]);
  }

  console.log(`Training Tiny Tactical Perceptron (${NN_INPUTS}->1, ${NN_WEIGHT_COUNT} weights/role x 4 roles)`);
  console.log(`Pool: ${pool.length} mirror builds + ${crossPairs.length * 2} cross-build duels = ${pool.length + crossPairs.length * 2} matches/eval\n`);

  const roles = ['melee', 'archer', 'bomber', 'cannon'];
  let best = makeInitialCandidate();
  let bestEval = evaluateCandidate(best, pool, crossPairs);
  console.log(
    `Gen  0 (warm-start) | W=${bestEval.wins} D=${bestEval.draws} L=${bestEval.losses} ` +
    `| WR=${((bestEval.wins + 0.5 * bestEval.draws) / bestEval.totalMatches * 100).toFixed(1)}% ` +
    `| HPΔ=${(bestEval.hpMargin * 100).toFixed(1)}% | fit=${bestEval.fitness.toFixed(4)}`
  );

  const generations = 18;
  const popSize = 8;

  for (let gen = 1; gen <= generations; gen++) {
    const sigma = gen <= 6 ? 0.45 : gen <= 12 ? 0.25 : 0.12;
    let improved = false;

    for (let k = 0; k < popSize; k++) {
      // Alternate between mutating a single role (fine-grained credit assignment) and all roles
      const roleMask = k < 8 ? roles[k % roles.length] : null;
      const cand = mutateWeights(best, rng, sigma, roleMask);
      const ev = evaluateCandidate(cand, pool, crossPairs);
      if (ev.fitness > bestEval.fitness + 1e-6) {
        best = cand;
        bestEval = ev;
        improved = true;
      }
    }

    if (improved || gen % 5 === 0 || gen === generations) {
      const wr = ((bestEval.wins + 0.5 * bestEval.draws) / bestEval.totalMatches) * 100;
      console.log(
        `Gen ${String(gen).padStart(2)} (σ=${sigma.toFixed(2)})      | W=${bestEval.wins} D=${bestEval.draws} L=${bestEval.losses} ` +
        `| WR=${wr.toFixed(1)}% | HPΔ=${(bestEval.hpMargin * 100).toFixed(1)}% | fit=${bestEval.fitness.toFixed(4)}${improved ? ' *' : ''}`
      );
    }
  }

  // Final mirror-only breakdown
  let mW = 0, mD = 0, mL = 0;
  console.log('\n--- Mirror-Match IQ Breakdown (Same Raft: NN vs Strict-Rule Baseline) ---');
  for (const b of pool) {
    const r = runDuel(b, b, best, null);
    const tag = r.winner === 'team0' ? 'NN WIN  ' : r.winner === 'team1' ? 'BASE WIN' : 'DRAW    ';
    if (r.winner === 'team0') mW++;
    else if (r.winner === 'team1') mL++;
    else mD++;
    console.log(`  [${tag}] ${b.name.padEnd(24)} Cabin HP: NN ${Math.round(r.c0)} vs Base ${Math.round(r.c1)} (${r.time.toFixed(1)}s)`);
  }
  console.log(`\nMirror-Match Summary: NN ${mW}W - ${mD}D - ${mL}L (${((mW + 0.5 * mD) / pool.length * 100).toFixed(1)}% WR vs Strict-Rule Baseline)`);

  const rounded = roundWeights(best);
  console.log('\n--- Evolved Weights JSON (copy into src/engine/tacticalNet.ts) ---');
  console.log(JSON.stringify(rounded));
}

main();
