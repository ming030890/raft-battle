export type Team = 0 | 1;

export type SoldierType =
  | 'swordsman'
  | 'shield'
  | 'archer'
  | 'knight'
  | 'bomber'
  | 'cannon'
  | 'ninja';

export type DeckUnitType = 'cabin' | 'barricade' | SoldierType;
export type EdgeComponentType = 'rail' | 'ram';
export type ComponentType = DeckUnitType | EdgeComponentType;
export type ToolType = ComponentType | 'erase';
export type RailEdge = 'left' | 'right' | 'rear';
export type ComponentCategory = 'cabin' | 'structure' | 'melee' | 'ranged';

export interface ComponentSpec {
  type: ComponentType;
  name: string;
  shortName: string;
  uiLabel: string;
  uiHint: string;
  roleTag: string;
  category: ComponentCategory;
  cost: number;
  hp: number;
  mass: number;
  radius: number;
  moveSpeed: number;
  damage: number;
  chargeDamage?: number;
  attackInterval: number;
  range: number;
  knockback: number;
  recoil?: number;
  splashRadius?: number;
  frontalArrowMult?: number;
  vaultDistance?: number;
  placement: 'deck' | 'edge' | 'prow';
}

export interface RulesConfig {
  simVersion: number;
  cols: number;
  rows: number;
  budget: number;
  dt: number;
  maxDuration: number;
  maxTicks: number;
  arenaWidth: number;
  arenaHeight: number;
  deckLeft: number;
  deckRight: number;
  contactY: number;
  maxHalfGap: number;
  approachDuration: number;
  contactDuration: number;
  retreatDuration: number;
  baseCollisionDamage: number;
  ramBonusDamage: number;
  ramBarricadeDamage: number;
  ramBarricadeMitigation: number;
  ramShockRadius: number;
  ramShockImpulse: number;
  collisionJolt: number;
}

export interface DeckItem {
  type: DeckUnitType;
  col: number;
  row: number;
}

export interface RailItem {
  edge: RailEdge;
  index: number;
}

export interface RamItem {
  col: number;
}

export interface RaftBuild {
  name?: string;
  deck: DeckItem[];
  rails: RailItem[];
  ram: RamItem | null;
}

export interface PresetRaft {
  id: string;
  stage: number;
  name: string;
  author: string;
  difficulty: string;
  stars: number;
  tagline: string;
  tip: string;
  unlocksComponent?: ComponentType;
  allowOverBudget?: boolean;
  deck: DeckItem[];
  rails: RailItem[];
  ram: RamItem | null;
}

export type OpponentSource =
  | { kind: 'preset'; stage: number; id: string; data: PresetRaft }
  | {
      kind: 'code';
      id: string;
      data: {
        id: string;
        name: string;
        tagline: string;
        tip?: string;
        deck: DeckItem[];
        rails: RailItem[];
        ram: RamItem | null;
      };
    };

export interface ValidationError {
  code: string;
  message: string;
  cell?: { col: number; row: number };
}

export interface ValidationResult {
  valid: boolean;
  spent: number;
  remaining: number;
  soldierCount: number;
  railCount: number;
  hasRam: boolean;
  openProwCount: number;
  errors: ValidationError[];
}

export type RaftCyclePhase = 'approach' | 'contact' | 'retreat';

export interface SimSoldier {
  id: number;
  spawnIndex: number;
  team: Team;
  type: SoldierType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  anchorLocalX: number;
  anchorLocalY: number;
  supportRaft: Team | null;
  hp: number;
  maxHp: number;
  mass: number;
  radius: number;
  atkCd: number;
  chargeCd: number;
  chargingTimer: number;
  chargeDirX: number;
  chargeDirY: number;
  vaultCd: number;
  vaultTimer: number;
  vaultDuration: number;
  vaultStartX: number;
  vaultStartY: number;
  vaultTargetX: number;
  vaultTargetY: number;
  landRecovery: number;
  state: 'active' | 'falling' | 'dead';
  fallTimer: number;
  hitFlash: number;
  attackFlash: number;
  blockFlash: number;
  panicTimer: number;
}

export interface SimStructure {
  id: number;
  team: Team;
  type: 'cabin' | 'barricade';
  col: number;
  row: number;
  localX: number;
  localY: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
}

export interface SimRail {
  id: number;
  team: Team;
  edge: RailEdge;
  index: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
}

export interface SimProjectile {
  id: number;
  team: Team;
  kind: 'arrow' | 'bomb' | 'cannonball';
  x: number;
  y: number;
  vx: number;
  vy: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  flightTime: number;
  flightDuration: number;
  damage: number;
  knockback: number;
  splashRadius: number;
  radius: number;
  alive: boolean;
}

export interface SimRaftState {
  team: Team;
  prowY: number;
  sternY: number;
  vy: number;
  ramCol: number | null;
  shakeTimer: number;
}

export interface SimEvent {
  type:
    | 'raft_collision'
    | 'splash'
    | 'rail_hit'
    | 'rail_break'
    | 'barricade_break'
    | 'cabin_hit'
    | 'melee'
    | 'charge'
    | 'ninja_vault'
    | 'arrow_fire'
    | 'bomb_explode'
    | 'cannon_fire'
    | 'cannon_hit'
    | 'shield_block'
    | 'ko';
  team?: Team;
  x?: number;
  y?: number;
  radius?: number;
  intensity?: number;
  ramHit?: boolean;
}

export interface SimSnapshot {
  tick: number;
  time: number;
  phase: RaftCyclePhase;
  collisionCount: number;
  status: 'running' | 'team0' | 'team1' | 'draw';
  winner: 'team0' | 'team1' | 'draw' | null;
  reason: string | null;
  rafts: [SimRaftState, SimRaftState];
  soldiers: SimSoldier[];
  structures: SimStructure[];
  rails: SimRail[];
  projectiles: SimProjectile[];
  cabins: [SimStructure | undefined, SimStructure | undefined];
  events: SimEvent[];
}

export interface SimResult {
  winner: 'team0' | 'team1' | 'draw';
  reason: string;
  ticks: number;
  duration: number;
  collisions: number;
  cabinHp: [number, number];
  aliveSoldiers: [number, number];
  overboardCount: [number, number];
}

export interface BuildSummary {
  valid: boolean;
  spent: number;
  remaining: number;
  soldierCount: number;
  railCount: number;
  hasRam: boolean;
  counts: Partial<Record<ComponentType, number>>;
  summaryText: string;
}

export type ShareParseResult =
  | {
      ok: true;
      code: string;
      build: RaftBuild;
      validation: ValidationResult;
      summary: BuildSummary;
    }
  | {
      ok: false;
      error: string;
    };
