import { STARTER_UNLOCKED_COMPONENTS } from '../config/rules.ts';
import type { ComponentType, PresetRaft, RaftBuild } from './types.ts';

// 8 Progressive Campaign Stages — "Beat X to unlock X"!
// Starter roster: Swordsman, Wall, Rail, Cabin.
// Clearing Stages 1..7 unlocks 1 component each: Archer -> Shield -> Ram -> Knight -> Bomber -> Cannon -> Ninja.
// Later & themed fun stages may exceed 700g (allowOverBudget: true) as asymmetric CPU boss encounters.
// Deck coordinates: col 0..4 (left..right), row 0..3 (0 = front prow, 3 = rear stern)
export const PRESETS: PresetRaft[] = [
  {
    // Stage 1: Acorn Volley (300g) — Beat Archers to unlock Archer!
    // 2× archer (160) + 1× swordsman (70) + 1× barricade (30) + 2× rail (40) = 300g
    id: 'boarding-rush',
    stage: 1,
    name: 'Acorn Volley',
    author: 'Clover Archers',
    difficulty: 'Starter',
    stars: 1,
    unlocksComponent: 'archer',
    tagline: 'Acorn Archers firing across the water — rush aboard with Swordsmen to unlock Archers!',
    tip: 'Use your full 700g budget! Swarm the prow with Swordsmen and protect your rear with Rails.',
    deck: [
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'barricade', col: 1, row: 1 },
      { type: 'archer', col: 1, row: 2 },
      { type: 'archer', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: null
  },
  {
    // Stage 2: Shield Wall Vanguard (450g) — Beat Shields to unlock Shield!
    // 2× shield (180) + 2× archer (160) + 1× swordsman (70) + 2× rail (40) = 450g
    id: 'battering-ram',
    stage: 2,
    name: 'Shield Wall Vanguard',
    author: 'Pudding Armada',
    difficulty: 'Vanguard',
    stars: 2,
    unlocksComponent: 'shield',
    tagline: 'Twin Pudding Shields soaking up arrows — break their flanks to unlock Shield Bearers!',
    tip: 'Shields block frontal arrows — overwhelm their sides with Swordsmen while Archers pick off gaps!',
    deck: [
      { type: 'shield', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'archer', col: 1, row: 2 },
      { type: 'archer', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: null
  },
  {
    // Stage 3: Iron Prow Ram (630g) — Beat Battering Ram to unlock Ram!
    // 1× ram (70) + 2× shield (180) + 3× swordsman (210) + 1× archer (80) + 1× barricade (30) + 3× rail (60) = 630g
    id: 'artillery-fortress',
    stage: 3,
    name: 'Iron Prow Ram',
    author: 'Iron Prow Crew',
    difficulty: 'Impact',
    stars: 2,
    unlocksComponent: 'ram',
    tagline: 'A heavy Battering Ram rattling your Cabin on every clash — survive the shock to unlock the Ram!',
    tip: 'Place a Timber Wall on col 2 right in front of their Ram to cushion the impact, and rail your edges!',
    deck: [
      { type: 'swordsman', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'swordsman', col: 4, row: 0 },
      { type: 'barricade', col: 2, row: 1 },
      { type: 'archer', col: 2, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 0 },
      { edge: 'right', index: 0 },
      { edge: 'rear', index: 2 }
    ],
    ram: { col: 2 }
  },
  {
    // Stage 4: Royal Cavalry (690g) — Beat Knights to unlock Knight!
    // 3× knight (330) + 2× shield (180) + 1× archer (80) + 1× ram (70) + 1× barricade (30) = 690g
    id: 'blast-trap',
    stage: 4,
    name: 'Royal Cavalry',
    author: 'Pony Lancers',
    difficulty: 'Charge',
    stars: 3,
    unlocksComponent: 'knight',
    tagline: 'Three Pony Knights charging across on impact to bowl your crew into the sea!',
    tip: 'Anchor your frontline with heavy Shields and mount Side/Rear Rails so Knights cannot knock you off!',
    deck: [
      { type: 'knight', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'knight', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'knight', col: 4, row: 0 },
      { type: 'barricade', col: 2, row: 1 },
      { type: 'archer', col: 2, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [],
    ram: { col: 2 }
  },
  {
    // Stage 5: Fun Formation — ALL BOMBERS! (690g) — Beat Bombers to unlock Bomber!
    // 4× bomber (480) + 3× barricade (90) + 6× rail (120) = 690g
    id: 'heavy-phalanx',
    stage: 5,
    name: 'All-Bomber Frenzy',
    author: 'Popcorn Corsairs',
    difficulty: 'Chaos',
    stars: 3,
    unlocksComponent: 'bomber',
    tagline: 'Pure gunpowder chaos! Four Popcorn Bombers lobbing blasts over walls — beat them to unlock Bombers!',
    tip: 'Mount Side & Rear Rails, anchor with Shields, and charge straight through with Knights!',
    deck: [
      { type: 'barricade', col: 0, row: 0 },
      { type: 'barricade', col: 2, row: 0 },
      { type: 'barricade', col: 4, row: 0 },
      { type: 'bomber', col: 0, row: 2 },
      { type: 'bomber', col: 1, row: 2 },
      { type: 'bomber', col: 3, row: 2 },
      { type: 'bomber', col: 4, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 2 },
      { edge: 'right', index: 2 },
      { edge: 'rear', index: 0 },
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 },
      { edge: 'rear', index: 4 }
    ],
    ram: null
  },
  {
    // Stage 6: Royal Cannon Battery (660g) — Beat Cannons to unlock Cannon!
    // 2× cannon (280) + 2× shield (180) + 1× archer (80) + 6× rail (120) = 660g
    id: 'corner-citadel',
    stage: 6,
    name: 'Royal Cannon Battery',
    author: 'Dumpling Gunners',
    difficulty: 'Firepower',
    stars: 4,
    unlocksComponent: 'cannon',
    tagline: 'Twin recoil-braced Dumpling Cannons pounding your deck across open water — sink them to unlock Cannons!',
    tip: 'Use Shields + Bombers to scatter their gunners, or rush their flanks with Knights!',
    deck: [
      { type: 'shield', col: 1, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'cannon', col: 1, row: 2 },
      { type: 'archer', col: 2, row: 2 },
      { type: 'cannon', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 2 },
      { edge: 'right', index: 2 },
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 2 },
      { edge: 'rear', index: 3 },
      { edge: 'rear', index: 4 }
    ],
    ram: null
  },
  {
    // Stage 7: Fun Formation — Shadow Clan Ambush (830g CPU cheat!) — Beat Ninjas to unlock Shadow Ninja!
    // 3× ninja (300) + 2× shield (180) + 1× swordsman (70) + 2× bomber (240) + 2× rail (40) = 830g
    id: 'storm-raiders',
    stage: 7,
    name: 'Shadow Clan Ambush',
    author: 'Midnight Shinobi',
    difficulty: 'Ambush',
    stars: 4,
    unlocksComponent: 'ninja',
    allowOverBudget: true,
    tagline: 'Three Shadow Ninjas vault over your front wall on clash — survive their ambush to unlock Ninjas!',
    tip: 'Guard your rear deck with Swordsmen or Bombers — fragile Ninjas hate splash knockback!',
    deck: [
      { type: 'ninja', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'ninja', col: 4, row: 0 },
      { type: 'ninja', col: 2, row: 1 },
      { type: 'bomber', col: 1, row: 2 },
      { type: 'bomber', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: null
  },
  {
    // Stage 8: Grand Admiral's Armada (880g Final Boss!)
    // 1× ram (70) + 2× shield (180) + 1× knight (110) + 2× ninja (200) + 1× bomber (120) + 1× cannon (140) + 3× rail (60) = 880g
    id: 'admirals-flagship',
    stage: 8,
    name: "Admiral's Armada",
    author: 'Grand Admiral Mochi',
    difficulty: 'Boss',
    stars: 5,
    allowOverBudget: true,
    tagline: 'The over-budget final boss! Ram, Shields, Knight, Twin Ninjas, Bomber & braced Cannon!',
    tip: 'Every tool is unlocked — study their lanes, rail your edges, and craft a sharp counter-raft!',
    deck: [
      { type: 'ninja', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'knight', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'ninja', col: 4, row: 0 },
      { type: 'bomber', col: 1, row: 2 },
      { type: 'cannon', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'right', index: 2 },
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: { col: 2 }
  },
  {
    // Stage 9: Iron Citadel (750g Fortress Puzzle Boss!)
    // 2× shield (180) + 3× barricade (90) + 2× cannon (280) + 2× archer (160) + 2× rail (40) = 750g
    id: 'iron-citadel',
    stage: 9,
    name: 'Iron Citadel',
    author: 'Bastion Wardens',
    difficulty: 'Fortress',
    stars: 5,
    allowOverBudget: true,
    tagline: 'A walled cannon fortress that crushes frontal charges — find a way over the barricades!',
    tip: 'Frontal rushes stall on the 3 center Walls while twin Cannons fire — Shadow Ninjas vault straight over!',
    deck: [
      { type: 'shield', col: 0, row: 0 },
      { type: 'barricade', col: 1, row: 0 },
      { type: 'barricade', col: 2, row: 0 },
      { type: 'barricade', col: 3, row: 0 },
      { type: 'shield', col: 4, row: 0 },
      { type: 'archer', col: 0, row: 2 },
      { type: 'cannon', col: 1, row: 2 },
      { type: 'cannon', col: 3, row: 2 },
      { type: 'archer', col: 4, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: null
  },
  {
    // Stage 10: Shogun's Dreadnought (1040g CLI-Evolved Grandmaster Final Boss!)
    // 1× knight (110) + 2× ninja (200) + 1× swordsman (70) + 3× archer (240) + 2× bomber (240) + 1× cannon (140) + 2× rail (40) = 1040g
    id: 'shoguns-dreadnought',
    stage: 10,
    name: "Shogun's Dreadnought",
    author: 'Grandmaster AI',
    difficulty: 'Legend',
    stars: 5,
    allowOverBudget: true,
    tagline: 'A CLI-evolved 1040g juggernaut that crushes every mono-spam build — only true combined-arms counters win!',
    tip: 'Pure spam fails here! Mix Walls, a frontline Shield/Ninja, and braced Artillery to break its crossfire.',
    deck: [
      { type: 'swordsman', col: 0, row: 0 },
      { type: 'knight', col: 2, row: 0 },
      { type: 'ninja', col: 3, row: 0 },
      { type: 'ninja', col: 0, row: 1 },
      { type: 'bomber', col: 2, row: 1 },
      { type: 'archer', col: 4, row: 1 },
      { type: 'archer', col: 0, row: 2 },
      { type: 'cannon', col: 1, row: 2 },
      { type: 'archer', col: 2, row: 2 },
      { type: 'bomber', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'right', index: 1 },
      { edge: 'rear', index: 1 }
    ],
    ram: null
  }
];

// Starter formation using ONLY starter-unlocked components (310g spent, 390g left to customize)
export const DEFAULT_PLAYER_RAFT: RaftBuild = {
  name: 'My First Raft',
  deck: [
    { type: 'swordsman', col: 1, row: 0 },
    { type: 'swordsman', col: 2, row: 0 },
    { type: 'swordsman', col: 3, row: 0 },
    { type: 'swordsman', col: 2, row: 1 },
    { type: 'barricade', col: 0, row: 1 },
    { type: 'cabin', col: 2, row: 3 }
  ],
  rails: [],
  ram: null
};

export function getUnlockedComponents(beatenIds: Set<string>): Set<ComponentType> {
  const unlocked = new Set<ComponentType>(STARTER_UNLOCKED_COMPONENTS);
  for (const preset of PRESETS) {
    if (preset.unlocksComponent && beatenIds.has(preset.id)) {
      unlocked.add(preset.unlocksComponent);
    }
  }
  return unlocked;
}

export function getUnlockStageForComponent(type: ComponentType): number | null {
  const found = PRESETS.find((p) => p.unlocksComponent === type);
  return found ? found.stage : null;
}

export function isStageUnlocked(stage: number, beatenIds: Set<string>): boolean {
  if (stage <= 1) return true;
  const current = PRESETS.find((p) => p.stage === stage);
  if (current && beatenIds.has(current.id)) return true;
  const prev = PRESETS.find((p) => p.stage === stage - 1);
  return Boolean(prev && beatenIds.has(prev.id));
}

export function getPresetByIdOrStage(idOrStage: string | number): PresetRaft | null {
  const num = Number(idOrStage);
  if (Number.isInteger(num) && num >= 1 && num <= PRESETS.length) {
    return PRESETS[num - 1];
  }
  const key = String(idOrStage || '').toLowerCase();
  return PRESETS.find((p) => p.id === key || p.name.toLowerCase() === key) ?? null;
}
