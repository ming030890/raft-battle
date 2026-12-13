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

test('All 8 rival raft presets validate at exact 700g budget with open boarding routes', () => {
  assert.equal(PRESETS.length, 8);
  for (let i = 0; i < PRESETS.length; i++) {
    const p = PRESETS[i];
    assert.equal(p.stage, i + 1);
    const val = validateRaftBuild(p);
    assert.equal(val.valid, true, `Preset "${p.name}" failed: ${val.errors.map((e) => e.message).join('; ')}`);
    assert.equal(val.spent, BUDGET, `Preset "${p.name}" spent ${val.spent} !== ${BUDGET}`);
    assert.ok(val.openProwCount >= 1);
    assert.equal(getPresetByIdOrStage(p.stage), p);
    assert.equal(getPresetByIdOrStage(p.id), p);
  }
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

test('TR1 build codes round-trip, detect tamper CRC, mirror horizontally, and parse share links', () => {
  const code = encodeRaftBuild(PRESETS[5]); // Corner Citadel with off-center cabin, rails, barricades
  assert.equal(code.startsWith('TR1-'), true);

  const decoded = decodeRaftBuild(code);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) throw new Error('Expected valid decode');
  assert.equal(decoded.validation.valid, true);
  assert.equal(decoded.validation.spent, BUDGET);
  assert.equal(encodeRaftBuild(decoded.build), code);

  // Tamper checksum
  const bad = code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A');
  assert.equal(decodeRaftBuild(bad).ok, false);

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
    assert.equal(parsed.summary.spent, BUDGET);
  }
  assert.equal(parseRaftShareInput(formatRaftChallenge(PRESETS[0])).ok, true);
  assert.ok(summarizeRaftBuild(PRESETS[0]).summaryText.includes('Ram'));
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
  assert.equal(new SettingsStore({ storage: mem }).hasExplicitLocale(), false);
  settings.setLocale('zh-TW');
  const reloadedSettings = new SettingsStore({ storage: mem });
  assert.equal(reloadedSettings.isMuted(), true);
  assert.equal(reloadedSettings.hasExplicitLocale(), true);
  assert.equal(reloadedSettings.getLocale(), 'zh-TW');
});

test('i18n covers all 6 requested locales with concise number-free soldier descriptions', async () => {
  const { LOCALE_OPTIONS, TRANSLATIONS, detectBrowserLocale } = await import('../src/i18n/index.ts');
  const { SOLDIER_TYPES, WORKSHOP_TOOLS } = await import('../src/config/rules.ts');
  const { QUICK_STARTERS } = await import('../src/config/content.ts');

  const expectedLocales = ['en', 'zh-TW', 'zh-CN', 'ja', 'ko', 'de'];
  assert.deepEqual(
    LOCALE_OPTIONS.map((o) => o.code),
    expectedLocales
  );

  for (const loc of expectedLocales) {
    const bundle = TRANSLATIONS[loc as keyof typeof TRANSLATIONS];
    assert.ok(bundle, `Missing bundle for ${loc}`);
    for (const tool of WORKSHOP_TOOLS) {
      const copy = bundle.components[tool];
      assert.ok(copy.name && copy.uiLabel && copy.roleTag && copy.uiHint, `Missing component copy for ${loc}.${tool}`);
      assert.equal(/\d/.test(copy.uiHint), false, `Component hint for ${loc}.${tool} should not contain numbers: ${copy.uiHint}`);
      assert.equal(/\d/.test(copy.roleTag), false, `Component roleTag for ${loc}.${tool} should not contain numbers: ${copy.roleTag}`);
    }
    for (const soldier of SOLDIER_TYPES) {
      assert.ok(bundle.components[soldier].uiHint.length <= 120, `Soldier description too verbose for ${loc}.${soldier}`);
    }
    for (const preset of PRESETS) {
      const pCopy = bundle.presets[preset.id];
      assert.ok(pCopy?.name && pCopy?.difficulty && pCopy?.tagline, `Missing preset copy for ${loc}.${preset.id}`);
    }
    for (const starter of QUICK_STARTERS) {
      const sCopy = bundle.starters[starter.label];
      assert.ok(sCopy?.label && sCopy?.sub, `Missing starter copy for ${loc}.${starter.label}`);
    }
  }

  assert.equal(detectBrowserLocale('zh-TW'), 'zh-TW');
  assert.equal(detectBrowserLocale('zh-HK'), 'zh-TW');
  assert.equal(detectBrowserLocale('zh-Hant'), 'zh-TW');
  assert.equal(detectBrowserLocale('zh-CN'), 'zh-CN');
  assert.equal(detectBrowserLocale('ja-JP'), 'ja');
  assert.equal(detectBrowserLocale('ko-KR'), 'ko');
  assert.equal(detectBrowserLocale('de-DE'), 'de');
  assert.equal(detectBrowserLocale('en-US'), 'en');
  assert.equal(detectBrowserLocale('fr-FR'), 'en');
  assert.equal(detectBrowserLocale(['fr-FR', 'zh-TW', 'en-US']), 'zh-TW');
  assert.equal(detectBrowserLocale(['es-ES', 'ko-KR']), 'ko');
});
