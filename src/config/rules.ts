import type {
  ComponentSpec,
  ComponentType,
  DeckItem,
  DeckUnitType,
  RailEdge,
  RailItem,
  RamItem,
  RulesConfig,
  SoldierType
} from '../engine/types.ts';

export const DEFAULT_RULES: RulesConfig = {
  simVersion: 1,
  cols: 5,
  rows: 4,
  budget: 700,
  dt: 1 / 60,
  maxDuration: 36,
  maxTicks: 36 * 60,
  arenaWidth: 7.2,
  arenaHeight: 12.8,
  deckLeft: 1.1,
  deckRight: 6.1,
  contactY: 6.4,
  maxHalfGap: 1.4,
  approachDuration: 2.2,
  contactDuration: 3.5,
  retreatDuration: 1.8,
  baseCollisionDamage: 18,
  ramBonusDamage: 22,
  ramBarricadeDamage: 55,
  ramBarricadeMitigation: 8,
  ramShockRadius: 2.45,
  ramShockImpulse: 7.0,
  collisionJolt: 1.85
};

export const BOARD_COLS = DEFAULT_RULES.cols;
export const BOARD_ROWS = DEFAULT_RULES.rows;
export const BUDGET = DEFAULT_RULES.budget;
export const MAX_DURATION = DEFAULT_RULES.maxDuration;

export const DECK_UNIT_ORDER: readonly DeckUnitType[] = [
  'cabin',
  'barricade',
  'swordsman',
  'shield',
  'archer',
  'knight',
  'bomber',
  'cannon'
];

export const RAIL_EDGE_ORDER: readonly RailEdge[] = ['left', 'right', 'rear'];

export const SOLDIER_TYPES: readonly SoldierType[] = [
  'swordsman',
  'shield',
  'archer',
  'knight',
  'bomber',
  'cannon'
];

export const WORKSHOP_TOOLS: readonly ComponentType[] = [
  'swordsman',
  'shield',
  'archer',
  'knight',
  'bomber',
  'cannon',
  'barricade',
  'rail',
  'ram',
  'cabin'
];

export const COMPONENTS: Record<ComponentType, ComponentSpec> = {
  cabin: {
    type: 'cabin',
    name: "Captain's Cabin",
    shortName: 'Cabin',
    uiLabel: 'Cabin',
    uiHint: 'Free mandatory objective (300 HP). Place anywhere on deck — destroy rival Cabin to win!',
    roleTag: 'Objective · 300 HP',
    category: 'cabin',
    cost: 0,
    hp: 300,
    mass: 999,
    radius: 0.44,
    moveSpeed: 0,
    damage: 0,
    attackInterval: 0,
    range: 0,
    knockback: 0,
    placement: 'deck'
  },
  barricade: {
    type: 'barricade',
    name: 'Timber Barricade',
    shortName: 'Wall',
    uiLabel: 'Wall',
    uiHint: 'Destructible deck wall (110 HP). Blocks soldiers, arrows & cannonballs; softens Ram shock.',
    roleTag: 'Obstacle · 110 HP',
    category: 'structure',
    cost: 30,
    hp: 110,
    mass: 999,
    radius: 0.44,
    moveSpeed: 0,
    damage: 0,
    attackInterval: 0,
    range: 0,
    knockback: 0,
    placement: 'deck'
  },
  rail: {
    type: 'rail',
    name: 'Side/Rear Rail',
    shortName: 'Rail',
    uiLabel: 'Rail',
    uiHint: 'Breakable wooden fence (130 HP) on side or rear edges. Catches knocked-back soldiers & Cannon recoil!',
    roleTag: 'Overboard Guard · 130 HP',
    category: 'structure',
    cost: 20,
    hp: 130,
    mass: 999,
    radius: 0.15,
    moveSpeed: 0,
    damage: 0,
    attackInterval: 0,
    range: 0,
    knockback: 0,
    placement: 'edge'
  },
  ram: {
    type: 'ram',
    name: 'Battering Ram',
    shortName: 'Ram',
    uiLabel: 'Ram',
    uiHint: 'Max 1 per raft on front prow. Boosts collision Cabin shock & blasts front foes backward without blocking boarding!',
    roleTag: 'Prow Impact · Max 1',
    category: 'structure',
    cost: 70,
    hp: 999,
    mass: 999,
    radius: 0.35,
    moveSpeed: 0,
    damage: 22,
    attackInterval: 0,
    range: 2.45,
    knockback: 7.0,
    placement: 'prow'
  },
  swordsman: {
    type: 'swordsman',
    name: 'Mochi Swordsman',
    shortName: 'Sword',
    uiLabel: 'Sword',
    uiHint: 'Balanced melee & boarder. Storms enemy decks on contact and stays aboard after retreat!',
    roleTag: 'Balanced Boarder',
    category: 'melee',
    cost: 70,
    hp: 86,
    mass: 1.0,
    radius: 0.3,
    moveSpeed: 2.05,
    damage: 18,
    attackInterval: 0.9,
    range: 0.92,
    knockback: 1.4,
    placement: 'deck'
  },
  shield: {
    type: 'shield',
    name: 'Pudding Shield',
    shortName: 'Shield',
    uiLabel: 'Shield',
    uiHint: 'Heavy 2.6× mass tank! Resists knockback, blocks 70% frontal arrows & body-blocks enemy boarders.',
    roleTag: 'Heavy Anchor',
    category: 'melee',
    cost: 90,
    hp: 170,
    mass: 2.6,
    radius: 0.35,
    moveSpeed: 1.35,
    damage: 12,
    attackInterval: 1.1,
    range: 0.95,
    knockback: 2.4,
    frontalArrowMult: 0.3,
    placement: 'deck'
  },
  archer: {
    type: 'archer',
    name: 'Acorn Archer',
    shortName: 'Archer',
    uiLabel: 'Archer',
    uiHint: 'Lightweight ranged attacker. Holds deck spot shooting across water — guard with Rails or Shields!',
    roleTag: 'Light Ranged',
    category: 'ranged',
    cost: 80,
    hp: 65,
    mass: 0.65,
    radius: 0.27,
    moveSpeed: 1.25,
    damage: 17,
    attackInterval: 1.25,
    range: 8.8,
    knockback: 1.1,
    recoil: 0.25,
    placement: 'deck'
  },
  knight: {
    type: 'knight',
    name: 'Pony Knight',
    shortName: 'Knight',
    uiLabel: 'Knight',
    uiHint: 'High-momentum charger! Launches across deck contact with huge knockback that bowls foes overboard!',
    roleTag: 'Momentum Charger',
    category: 'melee',
    cost: 110,
    hp: 165,
    mass: 1.6,
    radius: 0.33,
    moveSpeed: 2.6,
    damage: 26,
    chargeDamage: 54,
    attackInterval: 1.25,
    range: 0.98,
    knockback: 6.4,
    placement: 'deck'
  },
  bomber: {
    type: 'bomber',
    name: 'Popcorn Bomber',
    shortName: 'Bomber',
    uiLabel: 'Bomber',
    uiHint: 'Lobs explosive bombs OVER barricades! Blasts clusters with huge radial knockback toward the sea.',
    roleTag: 'Explosive Knockback',
    category: 'ranged',
    cost: 120,
    hp: 70,
    mass: 0.8,
    radius: 0.29,
    moveSpeed: 1.2,
    damage: 19,
    attackInterval: 2.85,
    range: 6.5,
    knockback: 5.4,
    splashRadius: 1.25,
    recoil: 0.4,
    placement: 'deck'
  },
  cannon: {
    type: 'cannon',
    name: 'Dumpling Cannon',
    shortName: 'Cannon',
    uiLabel: 'Cannon',
    uiHint: 'Heavy cannonball impact & knockback, with strong recoil! Brace with a rear Rail so it stays aboard.',
    roleTag: 'Heavy Impact & Recoil',
    category: 'ranged',
    cost: 140,
    hp: 100,
    mass: 1.35,
    radius: 0.34,
    moveSpeed: 0.9,
    damage: 54,
    attackInterval: 2.55,
    range: 9.8,
    knockback: 6.8,
    splashRadius: 0.85,
    recoil: 8.8,
    placement: 'deck'
  }
};

export function isSoldierType(type: string): type is SoldierType {
  return (
    type === 'swordsman' ||
    type === 'shield' ||
    type === 'archer' ||
    type === 'knight' ||
    type === 'bomber' ||
    type === 'cannon'
  );
}

export function isDeckUnitType(type: string): type is DeckUnitType {
  return type === 'cabin' || type === 'barricade' || isSoldierType(type);
}

export function normalizeDeckItem(raw: Partial<DeckItem> | null | undefined): DeckItem | null {
  if (!raw || typeof raw.type !== 'string' || !isDeckUnitType(raw.type)) return null;
  const col = Math.trunc(Number(raw.col));
  const row = Math.trunc(Number(raw.row));
  if (!Number.isFinite(col) || !Number.isFinite(row)) return null;
  return { type: raw.type, col, row };
}

export function normalizeRailItem(raw: Partial<RailItem> | null | undefined): RailItem | null {
  if (!raw || (raw.edge !== 'left' && raw.edge !== 'right' && raw.edge !== 'rear')) return null;
  const index = Math.trunc(Number(raw.index));
  if (!Number.isFinite(index)) return null;
  return { edge: raw.edge, index };
}

export function normalizeRamItem(raw: Partial<RamItem> | null | undefined): RamItem | null {
  if (!raw) return null;
  const col = Math.trunc(Number(raw.col));
  if (!Number.isFinite(col)) return null;
  return { col };
}
