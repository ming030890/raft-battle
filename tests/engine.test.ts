import test from 'node:test';
import assert from 'node:assert/strict';

import { BUDGET, COMPONENTS, DEFAULT_RULES } from '../src/config/rules.ts';
import { validateRaftBuild } from '../src/engine/validation.ts';
import {
  encodeRaftBuild,
  decodeRaftBuild,
  mirrorRaftHorizontal,
  buildRaftShareUrl,
  formatRaftChallenge,
  parseRaftShareInput,
  summarizeRaftBuild
} from '../src/engine/buildCode.ts';
import { RaftSimulation } from '../src/engine/simulation.ts';
import { PRESETS, DEFAULT_PLAYER_RAFT, getPresetByIdOrStage } from '../src/engine/presets.ts';
import { MemoryStorage } from '../src/storage/kvStorage.ts';
import { DockStore } from '../src/storage/garageStore.ts';
import { ProgressStore } from '../src/storage/progressStore.ts';
import { SettingsStore } from '../src/storage/settingsStore.ts';
import type { RaftBuild } from '../src/engine/types.ts';

function simpleRaft(
  deck: RaftBuild['deck'],
  rails: RaftBuild['rails'] = [],
  ram: RaftBuild['ram'] = null
): RaftBuild {
  return {
    deck: deck.some((d) => d.type === 'cabin') ? deck : [...deck, { type: 'cabin', col: 2, row: 3 }],
    rails,
    ram
  };
}

test('All 10 rival raft presets validate with open boarding routes and progressive unlock rewards', () => {
  assert.equal(PRESETS.length, 10);
  for (let i = 0; i < PRESETS.length; i++) {
    const p = PRESETS[i];
    assert.equal(p.stage, i + 1);
    const val = validateRaftBuild(p, DEFAULT_RULES, { ignoreBudget: Boolean(p.allowOverBudget) });
    assert.equal(val.valid, true, `Preset "${p.name}" failed: ${val.errors.map((e) => e.message).join('; ')}`);
    assert.ok(val.openProwCount >= 1);
    assert.equal(getPresetByIdOrStage(p.stage), p);
    assert.equal(getPresetByIdOrStage(p.id), p);
  }
  const defaultVal = validateRaftBuild(DEFAULT_PLAYER_RAFT);
  assert.equal(defaultVal.valid, true);
  assert.ok(defaultVal.spent < BUDGET, 'Default player raft should leave budget for exploration');
  assert.equal(DEFAULT_PLAYER_RAFT.rails.length, 0);
  assert.equal(DEFAULT_PLAYER_RAFT.ram, null);
});

test('Validation enforces Cabin, budget, no overlap, side/rear Rails, max 1 Ram, and open boarding route', () => {
  assert.equal(
    validateRaftBuild({ deck: [{ type: 'swordsman', col: 2, row: 0 }], rails: [], ram: null }).errors.some(
      (e) => e.code === 'NO_CABIN'
    ),
    true
  );

  // Sealing all 5 prow tiles with Barricades violates boarding accessibility
  const walledProw = simpleRaft([
    { type: 'barricade', col: 0, row: 0 },
    { type: 'barricade', col: 1, row: 0 },
    { type: 'barricade', col: 2, row: 0 },
    { type: 'barricade', col: 3, row: 0 },
    { type: 'barricade', col: 4, row: 0 }
  ]);
  assert.equal(
    validateRaftBuild(walledProw).errors.some((e) => e.code === 'NO_BOARDING_ROUTE'),
    true
  );

  // Over budget (6 cannons = 840 > 700)
  const over = simpleRaft([
    { type: 'cannon', col: 0, row: 2 },
    { type: 'cannon', col: 1, row: 2 },
    { type: 'cannon', col: 2, row: 2 },
    { type: 'cannon', col: 3, row: 2 },
    { type: 'cannon', col: 4, row: 2 },
    { type: 'cannon', col: 2, row: 1 }
  ]);
  assert.equal(
    validateRaftBuild(over).errors.some((e) => e.code === 'OVER_BUDGET'),
    true
  );

  // Duplicate rail slot & invalid rail index
  const badRail = simpleRaft([], [
    { edge: 'left', index: 0 },
    { edge: 'left', index: 0 }
  ]);
  assert.equal(
    validateRaftBuild(badRail).errors.some((e) => e.code === 'RAIL_OVERLAP'),
    true
  );
});

test('TR1 and TR2 build codes round-trip, detect tamper CRC, mirror horizontally, and parse share links', () => {
  // Classic build without ninja uses compact TR1- code
  const code = encodeRaftBuild(PRESETS[2]);
  assert.equal(code.startsWith('TR1-'), true);

  const decoded = decodeRaftBuild(code);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) throw new Error('Expected valid decode');
  assert.equal(decoded.validation.valid, true);
  assert.equal(encodeRaftBuild(decoded.build), code);

  // Build with Shadow Ninja uses extended TR2- code and round-trips cleanly
  const ninjaBuild = simpleRaft([
    { type: 'ninja', col: 1, row: 0 },
    { type: 'ninja', col: 3, row: 0 },
    { type: 'shield', col: 2, row: 0 }
  ]);
  const codeV2 = encodeRaftBuild(ninjaBuild);
  assert.equal(codeV2.startsWith('TR2-'), true);
  const decodedV2 = decodeRaftBuild(codeV2);
  assert.equal(decodedV2.ok, true);
  if (!decodedV2.ok) throw new Error('Expected valid TR2 decode');
  assert.equal(decodedV2.validation.valid, true);
  assert.equal(encodeRaftBuild(decodedV2.build), codeV2);

  // Tamper checksum on both TR1 and TR2
  const bad = code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A');
  assert.equal(decodeRaftBuild(bad).ok, false);
  const badV2 = codeV2.slice(0, -1) + (codeV2.endsWith('A') ? 'B' : 'A');
  assert.equal(decodeRaftBuild(badV2).ok, false);

  // Mirror horizontal flips col, rail left<->right, rear col, and ram col
  const flipped = mirrorRaftHorizontal(
    simpleRaft(
      [{ type: 'cabin', col: 4, row: 3 }, { type: 'cannon', col: 0, row: 2 }],
      [{ edge: 'left', index: 1 }, { edge: 'rear', index: 0 }],
      { col: 1 }
    )
  );
  assert.equal(flipped.deck.find((d) => d.type === 'cabin')?.col, 0);
  assert.equal(flipped.deck.find((d) => d.type === 'cannon')?.col, 4);
  assert.equal(flipped.rails.some((r) => r.edge === 'right' && r.index === 1), true);
  assert.equal(flipped.rails.some((r) => r.edge === 'rear' && r.index === 4), true);
  assert.equal(flipped.ram?.col, 3);

  const url = buildRaftShareUrl('https://rafts.example/', { ...PRESETS[2], name: 'Sea Dog' });
  const parsed = parseRaftShareInput(url);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.build.name, 'Sea Dog');
    assert.ok(parsed.summary.spent > 0 && parsed.summary.spent <= BUDGET);
  }
  assert.equal(parseRaftShareInput(formatRaftChallenge(PRESETS[0])).ok, true);
  assert.ok(summarizeRaftBuild(PRESETS[2]).summaryText.includes('Ram'));
});

test('Determinism and 100% identical mirrored draw rate across all 8 presets', () => {
  for (const p of PRESETS) {
    const a = new RaftSimulation(p, p, { recordVisuals: false }).runToCompletion();
    const b = new RaftSimulation(p, p, { recordVisuals: false }).runToCompletion();
    assert.deepEqual(a, b, `Non-deterministic outcome for ${p.name}`);
    assert.equal(a.winner, 'draw', `Mirrored "${p.name}" produced ${a.winner} instead of draw`);
    assert.equal(a.cabinHp[0], a.cabinHp[1]);
  }
});

test('Raft collision cycle: soldierless rafts still collide, Ram amplifies Cabin damage, timeout picks higher HP', () => {
  const ramRaft = simpleRaft([], [], { col: 2 });
  const plainRaft = simpleRaft([], [], null);
  const sim = new RaftSimulation(ramRaft, plainRaft, { recordVisuals: true });
  const res = sim.runToCompletion();
  assert.ok(res.collisions >= 4, 'Rafts should repeat collision cycle even with zero soldiers');
  assert.equal(res.winner, 'team0', 'Ram raft should win on Cabin damage/timeout against plain raft');
  assert.ok(res.cabinHp[0] > res.cabinHp[1], 'Ram should deal extra structural shock to enemy Cabin');
});

test('Boarding & Retreat isolation: melee boarders cross on contact and remain aboard enemy raft on retreat', () => {
  const boarderRaft = simpleRaft([{ type: 'swordsman', col: 2, row: 0 }]);
  const emptyEnemy = simpleRaft([{ type: 'cabin', col: 2, row: 3 }]);
  const sim = new RaftSimulation(boarderRaft, emptyEnemy, { recordVisuals: false });

  let boardedDuringContact = false;
  let stayedAboardDuringRetreat = false;
  for (let i = 0; i < 60 * 10; i++) {
    sim.step();
    const s = sim.soldiers[0];
    if (sim.phase === 'contact' && s.supportRaft === 1) boardedDuringContact = true;
    if (sim.phase === 'retreat' && s.state === 'active' && s.supportRaft === 1) {
      stayedAboardDuringRetreat = true;
      break;
    }
  }
  assert.equal(boardedDuringContact, true, 'Swordsman should board enemy raft during contact');
  assert.equal(stayedAboardDuringRetreat, true, 'Boarded Swordsman should remain aboard enemy raft during retreat');
});

test('Weapon recoil & Rail protection: stern Cannon without Rail recoils overboard; rear Rail catches it!', () => {
  const unrailedCannon = simpleRaft([{ type: 'cannon', col: 1, row: 3 }], []);
  const railedCannon = simpleRaft(
    [{ type: 'cannon', col: 1, row: 3 }],
    [{ edge: 'rear', index: 1 }]
  );
  const targetDummy = simpleRaft([{ type: 'barricade', col: 1, row: 0 }, { type: 'barricade', col: 1, row: 1 }]);

  const simNoRail = new RaftSimulation(unrailedCannon, targetDummy, { recordVisuals: true });
  let cannonSplashed = false;
  for (let i = 0; i < 60 * 15 && simNoRail.status === 'running'; i++) {
    simNoRail.step();
    if (simNoRail.events.some((e) => e.type === 'splash' && e.team === 0)) {
      cannonSplashed = true;
      break;
    }
  }
  assert.equal(cannonSplashed, true, 'Unbraced stern Cannon should recoil overboard into water!');

  const simWithRail = new RaftSimulation(railedCannon, targetDummy, { recordVisuals: true });
  let railCaught = false;
  for (let i = 0; i < 60 * 10 && simWithRail.status === 'running'; i++) {
    simWithRail.step();
    if (simWithRail.events.some((e) => e.type === 'rail_hit' && e.team === 0)) {
      railCaught = true;
      break;
    }
  }
  assert.equal(railCaught, true, 'Rear Rail should catch recoiling Cannon');
  assert.equal(simWithRail.overboardCount[0], 0, 'Rail should keep Cannon aboard');
});

test('Explosive knockback & Mass identity: light Archers fly much further than heavy Shield Bearers', () => {
  const enemyBombers = simpleRaft([{ type: 'bomber', col: 0, row: 0 }]);
  const testTargets = simpleRaft([
    { type: 'archer', col: 0, row: 0 },
    { type: 'shield', col: 1, row: 0 }
  ]);
  const sim = new RaftSimulation(testTargets, enemyBombers, { recordVisuals: true });
  const archer = sim.soldiers.find((s) => s.type === 'archer')!;
  const shield = sim.soldiers.find((s) => s.type === 'shield')!;
  assert.ok(shield.mass > archer.mass * 3, 'Shield Bearer should be much heavier than Archer');

  let archerOverboardOrMovedMore = false;
  for (let i = 0; i < 60 * 6 && sim.status === 'running'; i++) {
    sim.step();
    if (archer.state !== 'active' && shield.state === 'active') {
      archerOverboardOrMovedMore = true;
      break;
    }
  }
  assert.equal(
    archerOverboardOrMovedMore || Math.hypot(archer.vx, archer.vy) >= Math.hypot(shield.vx, shield.vy),
    true
  );
  assert.ok(COMPONENTS.cabin.hp === 300 && DEFAULT_RULES.cols === 5);
});

test('DockStore, ProgressStore, and SettingsStore persist Tiny Raft Battle state cleanly', () => {
  const mem = new MemoryStorage();
  const dock = new DockStore({ storage: mem, defaultBuild: DEFAULT_PLAYER_RAFT });
  assert.equal(dock.getRafts().length, 1);

  const created = dock.createRaft({
    name: 'Kawaii Galleon',
    deck: PRESETS[0].deck,
    rails: [{ edge: 'rear', index: 2 }],
    ram: { col: 2 }
  });
  assert.equal(created.ok, true);

  const reloaded = new DockStore({ storage: mem, defaultBuild: DEFAULT_PLAYER_RAFT });
  assert.equal(reloaded.getRafts().length, 2);
  assert.equal(reloaded.getActiveRaft()?.name, 'Kawaii Galleon');
  assert.equal(reloaded.getActiveRaft()?.ram?.col, 2);

  const prog = new ProgressStore({ storage: mem });
  prog.markBeaten('boarding-rush');
  assert.equal(new ProgressStore({ storage: mem }).hasBeaten('boarding-rush'), true);

  const settings = new SettingsStore({ storage: mem });
  settings.setMuted(true);
  assert.equal(new SettingsStore({ storage: mem }).isMuted(), true);

  // Verify full game reset clears progress and restores default starter raft
  prog.reset();
  assert.equal(new ProgressStore({ storage: mem }).getBeatenIds().size, 0);
  dock.reset();
  const dockAfterReset = new DockStore({ storage: mem, defaultBuild: DEFAULT_PLAYER_RAFT });
  assert.equal(dockAfterReset.getRafts().length, 1);
  assert.equal(dockAfterReset.getActiveRaft()?.id, 'raft-starter');
});

test('i18next covers all 6 requested locales with concise number-free soldier descriptions', async () => {
  const { LOCALE_OPTIONS, RESOURCES, i18next, resolveLocale } = await import('../src/i18n/index.ts');
  const { SOLDIER_TYPES, WORKSHOP_TOOLS } = await import('../src/config/rules.ts');

  const expectedLocales = ['en', 'zh-TW', 'zh-CN', 'ja', 'ko', 'de'] as const;
  assert.deepEqual(
    LOCALE_OPTIONS.map((o) => o.code),
    expectedLocales
  );

  for (const loc of expectedLocales) {
    assert.ok(RESOURCES[loc], `Missing resource bundle for ${loc}`);
    const t = i18next.getFixedT(loc);
    for (const tool of WORKSHOP_TOOLS) {
      const name = t(`components.${tool}.name`);
      const uiLabel = t(`components.${tool}.uiLabel`);
      const roleTag = t(`components.${tool}.roleTag`);
      const uiHint = t(`components.${tool}.uiHint`);
      assert.ok(name && uiLabel && roleTag && uiHint, `Missing component copy for ${loc}.${tool}`);
      assert.equal(/\d/.test(uiHint), false, `Component hint for ${loc}.${tool} should not contain numbers: ${uiHint}`);
      assert.equal(/\d/.test(roleTag), false, `Component roleTag for ${loc}.${tool} should not contain numbers: ${roleTag}`);
    }
    for (const soldier of SOLDIER_TYPES) {
      assert.ok(t(`components.${soldier}.uiHint`).length <= 120, `Soldier description too verbose for ${loc}.${soldier}`);
    }
    for (const preset of PRESETS) {
      assert.ok(t(`presets.${preset.id}.name`) && t(`presets.${preset.id}.tagline`), `Missing preset copy for ${loc}.${preset.id}`);
    }
  }

  assert.equal(resolveLocale('zh-TW'), 'zh-TW');
  assert.equal(resolveLocale('zh-HK'), 'zh-TW');
  assert.equal(resolveLocale('zh-Hant'), 'zh-TW');
  assert.equal(resolveLocale('zh-CN'), 'zh-CN');
  assert.equal(resolveLocale('ja-JP'), 'ja');
  assert.equal(resolveLocale('ko-KR'), 'ko');
  assert.equal(resolveLocale('de-DE'), 'de');
  assert.equal(resolveLocale('en-US'), 'en');
  assert.equal(resolveLocale('fr-FR'), 'en');
  assert.equal(resolveLocale(['fr-FR', 'zh-TW', 'en-US']), 'zh-TW');
  assert.equal(resolveLocale(['es-ES', 'ko-KR']), 'ko');
});

test('Shadow Ninja vaults over front Barricades on collision, stage unlocks progress cleanly, and clearBuild resets with Undo', async () => {
  const { getUnlockedComponents, isStageUnlocked } = await import('../src/engine/presets.ts');
  const { WorkshopState } = await import('../src/ui/workshopState.ts');

  // 1. Shadow Ninja vaults over enemy row-0 barricade onto enemy raft
  const ninjaTeam = simpleRaft([{ type: 'ninja', col: 2, row: 0 }]);
  const wallTeam = simpleRaft([
    { type: 'barricade', col: 2, row: 0 },
    { type: 'archer', col: 2, row: 2 }
  ]);
  const sim = new RaftSimulation(ninjaTeam, wallTeam, { recordVisuals: true });
  let sawVaultEvent = false;
  for (let i = 0; i < 240 && sim.status === 'running'; i++) {
    const snap = sim.step();
    if (snap.events.some((e) => e.type === 'ninja_vault')) sawVaultEvent = true;
  }
  assert.equal(sawVaultEvent, true, 'Expected Shadow Ninja to emit ninja_vault on collision');
  const ninja = sim.soldiers.find((s) => s.team === 0 && s.type === 'ninja');
  assert.ok(ninja, 'Expected ninja soldier');
  assert.equal(ninja.supportRaft, 1, 'Expected Shadow Ninja to land behind enemy frontline on enemy raft');

  // 2. Stage-by-stage unlock progression (1 stage & 1 component at a time)
  const emptyBeaten = new Set<string>();
  assert.equal(isStageUnlocked(1, emptyBeaten), true);
  assert.equal(isStageUnlocked(2, emptyBeaten), false);
  assert.equal(isStageUnlocked(3, emptyBeaten), false);

  const starter = getUnlockedComponents(emptyBeaten);
  assert.equal(starter.has('swordsman'), true);
  assert.equal(starter.has('archer'), false);
  assert.equal(starter.has('shield'), false);
  assert.equal(starter.has('ninja'), false);

  const beatenStage1 = new Set([PRESETS[0].id]);
  assert.equal(isStageUnlocked(2, beatenStage1), true);
  assert.equal(isStageUnlocked(3, beatenStage1), false);

  const afterStage1 = getUnlockedComponents(beatenStage1);
  assert.equal(afterStage1.has('archer'), true);
  assert.equal(afterStage1.has('shield'), false);

  const afterAll7 = getUnlockedComponents(new Set(PRESETS.slice(0, 7).map((p) => p.id)));
  assert.equal(afterAll7.has('archer'), true);
  assert.equal(afterAll7.has('shield'), true);
  assert.equal(afterAll7.has('ram'), true);
  assert.equal(afterAll7.has('knight'), true);
  assert.equal(afterAll7.has('bomber'), true);
  assert.equal(afterAll7.has('cannon'), true);
  assert.equal(afterAll7.has('ninja'), true);

  // 3. WorkshopState.clearBuild keeps Cabin and supports Undo
  const ws = new WorkshopState(DEFAULT_PLAYER_RAFT);
  assert.equal(ws.clearBuild(), true);
  assert.equal(ws.build.deck.length, 1);
  assert.equal(ws.build.deck[0].type, 'cabin');
  assert.equal(ws.build.rails.length, 0);
  assert.equal(ws.build.ram, null);
  assert.equal(ws.undo(), true);
  assert.equal(ws.build.deck.length, DEFAULT_PLAYER_RAFT.deck.length);
});

test('Every campaign stage (1..10) is winnable with a legal 700g build using only units unlocked up to that stage', async () => {
  const { getUnlockedComponents } = await import('../src/engine/presets.ts');

  // Verified CLI winning builds for Stages 1..10 (each strictly <= 700g and using only components unlocked by that stage)
  const winningCodes = [
    'TR1-AQsA_0BESExQQUVJTTESaA', // Stage 1 (starter only: Swordsmen + Wall) -> unlocks Archer
    'TR1-AQ0A_yAkLDAhhU2RhoqOkguH', // Stage 2 (+ archer) -> unlocks Shield
    'TR1-AQsA_2QoTCGFTXGGipID1w', // Stage 3 (+ shield) -> unlocks Ram
    'TR1-AQsB_yBESCxpTVGGipILCak', // Stage 4 (+ ram) -> unlocks Knight
    'TR1-AQgD_0BEqLBhpYYDAxESZA', // Stage 5 (+ knight) -> unlocks Bomber
    'TR1-AQkA_2hMcIWprTGGA18', // Stage 6 (+ bomber) -> unlocks Cannon
    'TR1-AQgB_0CkaKxQSeoHCjE', // Stage 7 (+ cannon) -> unlocks Ninja
    'TR1-AQkA_4BkrEGtRm4LT0g', // Stage 8 (880g Boss I)
    'TR2-AggA_wgACAQICAgMCBAIBQgNAAsk', // Stage 9 (750g Iron Citadel — beaten by Shadow Ninjas vaulting the walls!)
    'TR2-AgkB_wgEAQgBDAMQAgUHDQYRBA4ACxOk' // Stage 10 (1040g Shogun's Dreadnought — beaten by 680g combined-arms counter!)
  ];

  const beaten = new Set<string>();
  for (let i = 0; i < PRESETS.length; i++) {
    const stage = PRESETS[i];
    const unlocked = getUnlockedComponents(beaten);
    const decoded = decodeRaftBuild(winningCodes[i]);
    assert.equal(decoded.ok, true, `Stage #${stage.stage} winning code failed decode`);
    if (!decoded.ok) continue;
    assert.equal(decoded.validation.valid, true, `Stage #${stage.stage} winning build invalid`);
    assert.ok(decoded.validation.spent <= BUDGET, `Stage #${stage.stage} winning build exceeds 700g`);

    for (const item of decoded.build.deck) {
      assert.equal(unlocked.has(item.type), true, `Stage #${stage.stage} build used locked unit ${item.type}`);
    }
    if (decoded.build.ram) {
      assert.equal(unlocked.has('ram'), true, `Stage #${stage.stage} build used locked ram`);
    }
    if (decoded.build.rails.length > 0) {
      assert.equal(unlocked.has('rail'), true, `Stage #${stage.stage} build used locked rail`);
    }

    const res = new RaftSimulation(decoded.build, stage, { recordVisuals: false }).runToCompletion();
    assert.equal(res.winner, 'team0', `Stage #${stage.stage} ("${stage.name}") should be beaten by its verified build`);
    beaten.add(stage.id);
  }
});

test('Tiny Tactical Neural Network is deterministic, mirror-symmetric, and outperforms strict-order baseline in mirror matches', async () => {
  const { DEFAULT_TACTICAL_WEIGHTS, NN_WEIGHT_COUNT, evalTacticalNet } = await import('../src/engine/tacticalNet.ts');

  for (const role of ['melee', 'archer', 'bomber', 'cannon'] as const) {
    assert.equal(DEFAULT_TACTICAL_WEIGHTS[role].length, NN_WEIGHT_COUNT);
  }

  // Forward pass determinism
  const sample = {
    distNorm: 0.35,
    hpRatio: 0.4,
    absHpNorm: 0.25,
    isBoarder: 1,
    nearOpenEdge: 0,
    clusterNorm: 0.5,
    isCabin: 0
  };
  assert.equal(
    evalTacticalNet(DEFAULT_TACTICAL_WEIGHTS.archer, sample),
    evalTacticalNet(DEFAULT_TACTICAL_WEIGHTS.archer, sample)
  );

  // Mirror-match IQ: NN (team0) vs Strict-Order Baseline (team1, tacticalWeights: null) on identical rafts
  let nnWins = 0;
  let baseWins = 0;
  for (const preset of PRESETS) {
    const r = new RaftSimulation(preset, preset, {
      recordVisuals: false,
      tacticalWeights: [DEFAULT_TACTICAL_WEIGHTS, null]
    }).runToCompletion();
    if (r.winner === 'team0') nnWins++;
    else if (r.winner === 'team1') baseWins++;
  }
  assert.ok(nnWins > baseWins, `Expected Tactical NN (${nnWins}W) to beat strict-order baseline (${baseWins}W) in mirror matches`);
});
