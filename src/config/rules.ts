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
  'cannon',
  'ninja'
];

export const RAIL_EDGE_ORDER: readonly RailEdge[] = ['left', 'right', 'rear'];

export const SOLDIER_TYPES: readonly SoldierType[] = [
  'swordsman',
  'shield',
  'archer',
  'knight',
  'bomber',
  'cannon',
  'ninja'
];

export const WORKSHOP_TOOLS: readonly ComponentType[] = [
  'swordsman',
  'archer',
  'shield',
  'knight',
  'bomber',
  'cannon',
  'ninja',
  'barricade',
  'rail',
  'ram',
  'cabin'
];

export const STARTER_UNLOCKED_COMPONENTS: readonly ComponentType[] = [
  'cabin',
  'barricade',
  'rail',
  'swordsman',
  'archer'
];

export const COMPONENTS: Record<ComponentType, ComponentSpec> = {
  cabin: {
    type: 'cabin',
    name: "Captain's Cabin",
    shortName: 'Cabin',
    uiLabel: 'Cabin',
    uiHint: 'Your heart on deck. Keep it safe — sink the rival Cabin to win!',
    roleTag: 'Core Objective',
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
    uiHint: 'Sturdy deck wall that blocks shots, stalls boarders, and cushions Ram hits.',
    roleTag: 'Deck Wall',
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
    uiHint: 'Side or rear fence that catches sliding crew and bracing Cannons before they splash.',
    roleTag: 'Edge Guard',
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
    uiHint: 'Prow battering wedge that jolts the rival Cabin and shoves frontliners back on impact.',
    roleTag: 'Prow Crusher',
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
    uiHint: 'Scrappy all-rounder. Leaps onto rival decks at contact and keeps fighting aboard.',
    roleTag: 'All-Round Boarder',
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
    uiHint: 'Rock-solid frontline anchor. Shrugs off arrows, resists pushback, and plugs boarding lanes.',
    roleTag: 'Frontline Tank',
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
    uiHint: 'Steady backline shooter firing across the water. Easy to knock overboard without cover.',
    roleTag: 'Backline Shooter',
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
    uiHint: 'Fearless shock charger. Bursts across on clash to bowl rival crews straight into the sea.',
    roleTag: 'Shock Charger',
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
    uiHint: 'Arcs bombs right over walls to scatter packed crews toward the water.',
    roleTag: 'Lobbing Blaster',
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
    uiHint: 'Big punch, big kickback. Brace behind with a Rail or it may recoil itself overboard.',
    roleTag: 'Heavy Recoil Gun',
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
  },
  ninja: {
    type: 'ninja',
    name: 'Shadow Ninja',
    shortName: 'Ninja',
    uiLabel: 'Ninja',
    uiHint: 'Vaults over front walls on collision to ambush backline shooters. Fragile if caught!',
    roleTag: 'Vaulting Assassin',
    category: 'melee',
    cost: 100,
    hp: 78,
    mass: 0.78,
    radius: 0.27,
    moveSpeed: 2.4,
    damage: 25,
    attackInterval: 0.84,
    range: 0.92,
    knockback: 1.5,
    vaultDistance: 2.35,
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
    type === 'cannon' ||
    type === 'ninja'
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
