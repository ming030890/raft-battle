import { PRESETS } from '../src/engine/presets.ts';
import { RaftSimulation } from '../src/engine/simulation.ts';
import { validateRaftBuild } from '../src/engine/validation.ts';
import { DEFAULT_RULES } from '../src/config/rules.ts';

function pad(str, n) {
  return str + ' '.repeat(Math.max(0, n - str.length));
}

function runBalanceSuite() {
  const n = PRESETS.length;
  for (let i = 0; i < n; i++) {
    const val = validateRaftBuild(PRESETS[i], DEFAULT_RULES, { ignoreBudget: Boolean(PRESETS[i].allowOverBudget) });
    if (!val.valid) {
      console.error(`Preset "${PRESETS[i].name}" INVALID:`, val.errors);
      process.exitCode = 1;
      return;
    }
  }

  const wins = new Array(n).fill(0);
  const losses = new Array(n).fill(0);
  const draws = new Array(n).fill(0);
  const matrix = Array.from({ length: n }, () => new Array(n).fill('?'));
  const durations = [];
  let mirroredDraws = 0;
  let distinctMatchups = 0;
  let distinctDraws = 0;
  let totalOverboard = 0;
  let totalCollisions = 0;

  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const sim = new RaftSimulation(PRESETS[i], PRESETS[j], { recordVisuals: false });
      const res = sim.runToCompletion();
      totalOverboard += res.overboardCount[0] + res.overboardCount[1];
      totalCollisions += res.collisions;

      if (i === j) {
        if (res.winner === 'draw') mirroredDraws++;
        matrix[i][j] = res.winner === 'draw' ? 'D' : '!';
      } else {
        distinctMatchups++;
        durations.push(res.duration);
        if (res.winner === 'team0') {
          wins[i]++;
          losses[j]++;
          matrix[i][j] = 'W';
        } else if (res.winner === 'team1') {
          losses[i]++;
          wins[j]++;
          matrix[i][j] = 'L';
        } else {
          draws[i]++;
          draws[j]++;
          distinctDraws++;
          matrix[i][j] = 'D';
        }
      }
    }
  }
  const elapsedMs = performance.now() - t0;

  durations.sort((a, b) => a - b);
  const medianDur = durations[Math.floor(durations.length / 2)] || 0;
  const simulatedSeconds = n * n * DEFAULT_RULES.maxDuration;
  const speedRatio = Math.round((simulatedSeconds * 1000) / Math.max(1, elapsedMs));

  console.log('=== Tiny Raft Battle Headless Physics & Balance Suite ===\n');
  console.log('Preset                    | Sold | Cost | W  | L  | D  | Win Rate');
  console.log('-------------------------------------------------------------------');

  let viable = 0;
  let maxWr = 0;
  for (let i = 0; i < n; i++) {
    const val = validateRaftBuild(PRESETS[i]);
    const total = (n - 1) * 2;
    const wr = (wins[i] / total) * 100;
    if (wr >= 30) viable++;
    if (wr > maxWr) maxWr = wr;
    console.log(
      `${pad(PRESETS[i].name, 25)} | ${pad(String(val.soldierCount), 4)} | ${pad(String(val.spent), 4)} | ${pad(String(wins[i]), 2)} | ${pad(String(losses[i]), 2)} | ${pad(String(draws[i]), 2)} | ${wr.toFixed(1)}%`
    );
  }

  console.log('\nMatchup Matrix (Row = Bottom/Team0 vs Col = Top/Team1):');
  console.log('      ' + PRESETS.map((_, i) => pad(String(i), 2)).join(' '));
  for (let i = 0; i < n; i++) {
    console.log(` ${i}:   ${matrix[i].map((c) => pad(c, 2)).join(' ')} ${PRESETS[i].name}`);
  }

  const mirroredRate = (mirroredDraws / n) * 100;
  const distinctDrawRate = (distinctDraws / distinctMatchups) * 100;

  console.log('\nPhysics & Balance Summary:');
  console.log(`- Mirrored draw rate:         ${mirroredRate.toFixed(1)}% (target: 100%)`);
  console.log(`- Distinct draw rate:         ${distinctDrawRate.toFixed(1)}% (${distinctDraws}/${distinctMatchups})`);
  console.log(`- Median battle duration:     ${medianDur.toFixed(1)}s`);
  console.log(`- Avg collisions per battle:  ${(totalCollisions / (n * n)).toFixed(1)}`);
  console.log(`- Total overboard splashes:   ${totalOverboard} across ${n * n} battles`);
  console.log(`- Viable archetypes (>=30%):  ${viable}/${n}`);
  console.log(`- Strongest win rate:         ${maxWr.toFixed(1)}%`);
  console.log(`- Headless speed:             ${speedRatio}x real-time`);

  if (mirroredRate === 100 && totalOverboard > 0) {
    console.log('\nTINY RAFT BATTLE CORE PHYSICS & SYMMETRY PASSED!');
    process.exitCode = 0;
  } else {
    console.log('\nNOTE: Core invariant failed.');
    process.exitCode = 1;
  }
}

runBalanceSuite();
