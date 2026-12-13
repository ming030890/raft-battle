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
  budget: 650,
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
  ramBonusDamage: 16,
  ramBarricadeDamage: 48,
  ramBarricadeMitigation: 7,
  ramShockRadius: 2.35,
  ramShockImpulse: 5.8,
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
    uiHint: 'Destructible deck wall (130 HP). Blocks soldiers, arrows & cannonballs; softens Ram shock.',
    roleTag: 'Obstacle · 130 HP',
    category: 'structure',
    cost: 25,
    hp: 130,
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
    uiHint: 'Breakable wooden fence (90 HP) on side or rear edges. Catches knocked-back soldiers & Cannon recoil!',
    roleTag: 'Overboard Guard · 90 HP',
    category: 'structure',
    cost: 20,
    hp: 90,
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
    damage: 16,
    attackInterval: 0,
    range: 2.35,
    knockback: 5.8,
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
    cost: 60,
    hp: 105,
    mass: 1.0,
    radius: 0.3,
    moveSpeed: 2.05,
    damage: 22,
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
    cost: 85,
    hp: 190,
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
    cost: 75,
    hp: 65,
    mass: 0.65,
    radius: 0.27,
    moveSpeed: 1.25,
    damage: 18,
    attackInterval: 1.3,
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
    cost: 115,
    hp: 145,
    mass: 1.6,
    radius: 0.33,
    moveSpeed: 2.6,
    damage: 24,
    chargeDamage: 48,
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
    cost: 115,
    hp: 65,
    mass: 0.8,
    radius: 0.29,
    moveSpeed: 1.2,
    damage: 20,
    attackInterval: 2.75,
    range: 6.5,
    knockback: 5.8,
    splashRadius: 1.35,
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
    cost: 145,
    hp: 90,
    mass: 1.35,
    radius: 0.34,
    moveSpeed: 0.9,
    damage: 48,
    attackInterval: 2.75,
    range: 9.8,
    knockback: 6.8,
    splashRadius: 0.85,
    recoil: 6.2,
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
