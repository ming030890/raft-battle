#!/usr/bin/env node
import { COMPONENTS, DEFAULT_RULES } from '../src/config/rules.ts';
import { parseRaftShareInput, summarizeRaftBuild } from '../src/engine/buildCode.ts';
import { PRESETS, getPresetByIdOrStage } from '../src/engine/presets.ts';
import { RaftSimulation } from '../src/engine/simulation.ts';

function printHelp() {
  console.log(`Tiny Raft Battle — Headless CLI Replay & Physics Debugger

Usage:
  npm run replay -- <player> <opponent> [options]

Arguments:
  <player>     TR1- build code, full github.io share URL, preset stage (1-8), or preset name/id
  <opponent>   Preset stage (1-8), preset name/id, TR1- code/URL, or "all" (runs all 8 rivals)

Options:
  --from <sec>       Start time for detailed logs (default: 0)
  --to <sec>         End time for detailed logs (default: 36)
  --every <sec>      Print unit status snapshots every N seconds (e.g. --every 2)
  --at <t1,t2,...>   Render ASCII deck map & unit coordinates at timestamps (e.g. --at 10,18,22)
  --events           Print all combat events (collisions, shots, splashes, breaks)
  --unit <type>      Filter unit snapshots/fire logs (swordsman|shield|archer|knight|bomber|cannon)
  --json             Output structured JSON summary
  --help             Show this help message

Examples:
  npm run replay -- "https://ming030890.github.io/raft-battle/#c=TR1-AQcAAqSsRk7HC88T" all
  npm run replay -- TR1-AQcAAqSsRk7HC88T 4 --from 12 --events --at 17,20
  npm run replay -- 1 8 --every 3 --unit bomber
`);
}

function resolveBuild(spec, label) {
  if (!spec) throw new Error(`Missing ${label} argument.`);
  const preset = getPresetByIdOrStage(spec);
  if (preset) {
    return {
      label: `#${preset.stage} ${preset.name}`,
      build: { name: preset.name, deck: preset.deck, rails: preset.rails, ram: preset.ram }
    };
  }
  const parsed = parseRaftShareInput(spec);
  if (parsed.ok) {
    return {
      label: parsed.build.name || 'Custom Raft',
      build: parsed.build
    };
  }
  throw new Error(`Could not resolve ${label} "${spec}": ${parsed.error}`);
}

function parseArgs(argv) {
  const positional = [];
  const opts = {
    from: 0,
    to: DEFAULT_RULES.maxDuration,
    every: null,
    at: [],
    events: false,
    unit: null,
    json: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--events') opts.events = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--from') opts.from = Number(argv[++i] ?? 0);
    else if (a === '--to') opts.to = Number(argv[++i] ?? DEFAULT_RULES.maxDuration);
    else if (a === '--every') opts.every = Number(argv[++i] ?? 2);
    else if (a === '--unit') opts.unit = String(argv[++i] ?? '').toLowerCase();
    else if (a === '--at') {
      const raw = String(argv[++i] ?? '');
      opts.at = raw
        .split(',')
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isFinite(n) && n >= 0)
        .sort((x, y) => x - y);
    } else if (!a.startsWith('--')) {
      positional.push(a);
    }
  }
  return { positional, opts };
}

function fromProw(sim, team, y) {
  return team === 0 ? y - sim.rafts[0].prowY : sim.rafts[1].prowY - y;
}

function unitGlyph(type, team) {
  const map = {
    cabin: 'K',
    barricade: '#',
    swordsman: 'S',
    shield: 'D',
    archer: 'A',
    knight: 'N',
    bomber: 'B',
    cannon: 'C'
  };
  const ch = map[type] || '?';
  return team === 0 ? ch.toUpperCase() : ch.toLowerCase();
}

function renderAsciiSnapshot(sim) {
  const cols = DEFAULT_RULES.cols;
  const rows = DEFAULT_RULES.rows;
  const makeGrid = () => Array.from({ length: rows }, () => Array.from({ length: cols }, () => '..'));

  const topGrid = makeGrid(); // team 1 (visual row 0 = stern row 3, visual row 3 = prow row 0)
  const botGrid = makeGrid(); // team 0 (visual row 0 = prow row 0, visual row 3 = stern row 3)

  const put = (grid, r, c, token) => {
    const cr = Math.max(0, Math.min(rows - 1, Math.floor(r)));
    const cc = Math.max(0, Math.min(cols - 1, Math.floor(c)));
    grid[cr][cc] = grid[cr][cc] === '..' ? token : `${grid[cr][cc][0]}${token[1]}`;
  };

  for (const st of sim.structures) {
    if (!st.alive) continue;
    const ch = unitGlyph(st.type, st.team);
    if (st.team === 1) put(topGrid, rows - 1 - st.row, st.col, `${ch}${st.team}`);
    else put(botGrid, st.row, st.col, `${ch}${st.team}`);
  }

  for (const s of sim.soldiers) {
    if (s.state !== 'active') continue;
    const raftTeam = s.supportRaft ?? s.team;
    const col = s.x - DEFAULT_RULES.deckLeft;
    const fp = fromProw(sim, raftTeam, s.y);
    const ch = unitGlyph(s.type, s.team);
    if (raftTeam === 1) put(topGrid, rows - 1 - Math.floor(fp), Math.floor(col), `${ch}${s.team}`);
    else put(botGrid, Math.floor(fp), Math.floor(col), `${ch}${s.team}`);
  }

  const gap = Math.max(0, sim.rafts[0].prowY - sim.rafts[1].prowY);
  const c0 = sim.structures.find((st) => st.team === 0 && st.type === 'cabin');
  const c1 = sim.structures.find((st) => st.team === 1 && st.type === 'cabin');

  console.log(
    `\n--- ASCII Snapshot @ t=${sim.time.toFixed(1)}s [${sim.phase.toUpperCase()}] gap=${gap.toFixed(2)} | Blue Cabin=${Math.round(c0?.hp ?? 0)} vs Red Cabin=${Math.round(c1?.hp ?? 0)} ---`
  );
  console.log('    col:  0   1   2   3   4   (UPPER=Blue/T0, lower=Red/T1, K=Cabin #=Wall S=Sword D=Shield A=Archer N=Knight B=Bomber C=Cannon)');
  for (let vr = 0; vr < rows; vr++) {
    const logicRow = rows - 1 - vr;
    console.log(`T1 r${logicRow} | ${topGrid[vr].join('  ')} |`);
  }
  const gapBar = gap <= 0.05 ? '======== CONTACT ========' : `~~~~ water gap ${gap.toFixed(2)} ~~~~`;
  console.log(`      ${gapBar}`);
  for (let vr = 0; vr < rows; vr++) {
    console.log(`T0 r${vr} | ${botGrid[vr].join('  ')} |`);
  }
}

function nearestEnemyInfo(sim, s) {
  const enemyTeam = s.team === 0 ? 1 : 0;
  let best = { dist: Infinity, label: 'none' };
  for (const e of sim.soldiers) {
    if (e.state !== 'active' || e.team !== enemyTeam) continue;
    const d = Math.hypot(e.x - s.x, e.y - s.y);
    if (d < best.dist) best = { dist: d, label: `T${e.team}:${e.type}` };
  }
  for (const st of sim.structures) {
    if (!st.alive || st.team !== enemyTeam) continue;
    const d = Math.hypot(st.x - s.x, st.y - s.y);
    if (d < best.dist) best = { dist: d, label: `T${st.team}:${st.type}` };
  }
  return best;
}

function describeUnits(sim, unitFilter) {
  const lines = [];
  for (const s of sim.soldiers) {
    if (s.state !== 'active') continue;
    if (unitFilter && s.type !== unitFilter) continue;
    const spec = COMPONENTS[s.type];
    const raftTeam = s.supportRaft ?? s.team;
    const fp = fromProw(sim, raftTeam, s.y);
    const col = s.x - DEFAULT_RULES.deckLeft;
    const nearest = nearestEnemyInfo(sim, s);
    const outOfRange = spec.category === 'ranged' && nearest.dist > spec.range;
    const tag = outOfRange ? ` [OUT-OF-RANGE >${spec.range}]` : '';
    lines.push(
      `  T${s.team} ${s.type.padEnd(9)} onRaft=T${raftTeam} row=${fp.toFixed(2)} (anchor=${s.anchorLocalY.toFixed(1)}) col=${col.toFixed(2)} hp=${Math.round(s.hp)}/${s.maxHp} cd=${s.atkCd.toFixed(2)} nearest=${nearest.label}@${nearest.dist.toFixed(2)}${tag}`
    );
  }
  return lines;
}

function runSingleReplay(playerInfo, oppInfo, opts) {
  const sim = new RaftSimulation(playerInfo.build, oppInfo.build, { recordVisuals: true });
  const seenProj = new Set();
  const pendingAt = [...opts.at];
  let nextEvery = opts.every ? Math.max(opts.from, opts.every) : null;
  const eventLines = [];

  while (sim.status === 'running') {
    sim.step();
    const inWindow = sim.time >= opts.from - 1e-6 && sim.time <= opts.to + 1e-6;

    if (opts.events && inWindow) {
      for (const ev of sim.events) {
        if (
          ev.type === 'raft_collision' ||
          ev.type === 'splash' ||
          ev.type === 'rail_break' ||
          ev.type === 'barricade_break' ||
          ev.type === 'ko'
        ) {
          eventLines.push(
            `  [EV]   t=${sim.time.toFixed(1).padStart(4)}s ${sim.phase.padEnd(8)} ${ev.type}${ev.team !== undefined ? ` T${ev.team}` : ''}${ev.ramHit ? ' (RAM!)' : ''}`
          );
        }
      }
      for (const pr of sim.projectiles) {
        if (seenProj.has(pr.id)) continue;
        seenProj.add(pr.id);
        const shooterType = pr.kind === 'bomb' ? 'bomber' : pr.kind === 'arrow' ? 'archer' : 'cannon';
        if (opts.unit && opts.unit !== shooterType) continue;
        const fp = fromProw(sim, pr.team, pr.startY);
        const dist = Math.hypot(pr.targetX - pr.startX, pr.targetY - pr.startY);
        eventLines.push(
          `  [FIRE] t=${sim.time.toFixed(1).padStart(4)}s ${sim.phase.padEnd(8)} T${pr.team} ${pr.kind.padEnd(10)} row=${fp.toFixed(2)} col=${(pr.startX - DEFAULT_RULES.deckLeft).toFixed(2)} dist=${dist.toFixed(2)}`
        );
      }
    }

    if (nextEvery !== null && sim.time >= nextEvery - 1e-6 && sim.time <= opts.to + 1e-6) {
      eventLines.push(`--- t=${sim.time.toFixed(1)}s [${sim.phase}] ---`);
      eventLines.push(...describeUnits(sim, opts.unit));
      nextEvery += opts.every;
    }

    while (pendingAt.length > 0 && sim.time >= pendingAt[0] - 1e-6) {
      pendingAt.shift();
      if (!opts.json) {
        renderAsciiSnapshot(sim);
        for (const line of describeUnits(sim, opts.unit)) console.log(line);
      }
    }
  }

  const res = sim.runToCompletion();
  const aliveEnd = sim.soldiers
    .filter((s) => s.state === 'active')
    .map((s) => ({
      team: s.team,
      type: s.type,
      onRaft: s.supportRaft ?? s.team,
      row: Number(fromProw(sim, s.supportRaft ?? s.team, s.y).toFixed(2)),
      col: Number((s.x - DEFAULT_RULES.deckLeft).toFixed(2)),
      hp: Math.round(s.hp)
    }));

  return {
    player: playerInfo.label,
    opponent: oppInfo.label,
    result: res,
    aliveEnd,
    eventLines
  };
}

function main() {
  const { positional, opts } = parseArgs(process.argv.slice(2));
  if (opts.help || positional.length < 2) {
    printHelp();
    process.exit(opts.help ? 0 : 1);
  }

  const playerInfo = resolveBuild(positional[0], 'player');
  const oppArg = positional[1];

  if (oppArg.toLowerCase() === 'all') {
    const reports = PRESETS.map((p) =>
      runSingleReplay(
        playerInfo,
        { label: `#${p.stage} ${p.name}`, build: { name: p.name, deck: p.deck, rails: p.rails, ram: p.ram } },
        opts
      )
    );
    if (opts.json) {
      console.log(JSON.stringify({ player: playerInfo.label, summary: summarizeRaftBuild(playerInfo.build), reports }, null, 2));
      return;
    }
    const pSum = summarizeRaftBuild(playerInfo.build);
    console.log(`Player: ${playerInfo.label} (${pSum.spent}g — ${pSum.summaryText})\n`);
    console.log('Opponent              | Winner | Dur   | Cabin HP    | Cols | Splashes | Survivors');
    console.log('-----------------------------------------------------------------------------------------------');
    for (const r of reports) {
      const w = r.result.winner === 'team0' ? 'WIN ' : r.result.winner === 'team1' ? 'LOSS' : 'DRAW';
      const surv = r.aliveEnd.map((u) => `T${u.team}:${u.type}@r${u.row}`).join(', ') || 'none';
      console.log(
        `${r.opponent.padEnd(21)} | ${w}   | ${`${r.result.duration.toFixed(1)}s`.padEnd(5)} | ${`${r.result.cabinHp[0]} vs ${r.result.cabinHp[1]}`.padEnd(11)} | ${String(r.result.collisions).padEnd(4)} | ${`${r.result.overboardCount[0]}/${r.result.overboardCount[1]}`.padEnd(8)} | ${surv}`
      );
    }
    return;
  }

  const oppInfo = resolveBuild(oppArg, 'opponent');
  const report = runSingleReplay(playerInfo, oppInfo, opts);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const pSum = summarizeRaftBuild(playerInfo.build);
  const oSum = summarizeRaftBuild(oppInfo.build);
  console.log(`\n=== Headless Replay: ${report.player} vs ${report.opponent} ===`);
  console.log(`Blue (T0): ${pSum.spent}g — ${pSum.summaryText}`);
  console.log(`Red  (T1): ${oSum.spent}g — ${oSum.summaryText}`);
  console.log(
    `Result: ${report.result.winner.toUpperCase()} in ${report.result.duration.toFixed(1)}s — ${report.result.reason}`
  );
  console.log(
    `Cabin HP: Blue ${report.result.cabinHp[0]} vs Red ${report.result.cabinHp[1]} | Collisions: ${report.result.collisions} | Overboard: Blue ${report.result.overboardCount[0]}, Red ${report.result.overboardCount[1]}`
  );
  if (report.eventLines.length > 0) {
    console.log('\nTimeline:');
    for (const line of report.eventLines) console.log(line);
  }
  console.log(
    `\nEnd Survivors: ${report.aliveEnd.map((u) => `T${u.team}:${u.type}@r${u.row},c${u.col}(hp=${u.hp})`).join(' | ') || 'none'}`
  );
}

main();
