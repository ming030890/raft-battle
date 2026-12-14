import { STARTER_UNLOCKED_COMPONENTS } from '../config/rules.ts';
import type { ComponentType, PresetRaft, RaftBuild } from './types.ts';

// 8 Progressive Campaign Stages — increasing difficulty curve (measured via CLI WR)
// Clearing stages 1..6 unlocks 1 new component each: Shield -> Ram -> Knight -> Bomber -> Cannon -> Ninja.
// Later & themed fun stages may exceed 700g (allowOverBudget: true) as asymmetric CPU boss encounters.
// Deck coordinates: col 0..4 (left..right), row 0..3 (0 = front prow, 3 = rear stern)
export const PRESETS: PresetRaft[] = [
  {
    // Stage 1: Starter skirmish (440g) — Unlocks Shield
    // 3× swordsman (210) + 2× archer (160) + 1× barricade (30) + 2× rail (40) = 440g
    id: 'boarding-rush',
    stage: 1,
    name: 'Novice Deckhands',
    author: 'Clover Deckhands',
    difficulty: 'Starter',
    stars: 1,
    unlocksComponent: 'shield',
    tagline: 'A scrappy starter crew of Swordsmen and Archers — perfect for learning the ropes!',
    tip: 'Use your full 700g budget with Swordsmen up front and Archers behind a Barricade!',
    deck: [
      { type: 'swordsman', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'swordsman', col: 3, row: 0 },
      { type: 'barricade', col: 0, row: 1 },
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
    // Stage 2: Shield Wall (580g) — Unlocks Battering Ram
    // 2× shield (180) + 2× swordsman (140) + 2× archer (160) + 2× barricade (60) + 2× rail (40) = 580g
    id: 'battering-ram',
    stage: 2,
    name: 'Shield Wall Vanguard',
    author: 'Pudding Armada',
    difficulty: 'Vanguard',
    stars: 2,
    unlocksComponent: 'ram',
    tagline: 'Twin Shield Bearers block arrows while Archers rain fire from behind!',
    tip: 'Shields block frontal arrows — overwhelm their flanks with Swordsmen and your own Shields!',
    deck: [
      { type: 'barricade', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'barricade', col: 4, row: 0 },
      { type: 'swordsman', col: 2, row: 1 },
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
    // Stage 3: Iron Prow Chargers (660g) — Unlocks Knight
    // 1× ram (70) + 2× knight (220) + 2× shield (180) + 1× swordsman (70) + 1× archer (80) + 2× rail (40) = 660g
    id: 'artillery-fortress',
    stage: 3,
    name: 'Iron Prow Chargers',
    author: 'Iron Prow Crew',
    difficulty: 'Impact',
    stars: 2,
    unlocksComponent: 'knight',
    tagline: 'A prow Battering Ram backed by Twin Knights and Shields charging across!',
    tip: 'Put a Barricade on col 2 to cushion their Ram, and rail your sides to stay aboard!',
    deck: [
      { type: 'knight', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'knight', col: 4, row: 0 },
      { type: 'archer', col: 2, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: { col: 2 }
  },
  {
    // Stage 4: Fun Formation — ALL BOMBERS! (610g) — Unlocks Bomber
    // 4× bomber (480) + 3× barricade (90) + 2× rail (40) = 610g
    id: 'blast-trap',
    stage: 4,
    name: 'All-Bomber Frenzy',
    author: 'Popcorn Corsairs',
    difficulty: 'Chaos',
    stars: 3,
    unlocksComponent: 'bomber',
    tagline: 'Pure gunpowder chaos! Four Bombers behind Walls lobbing blasts to launch everyone overboard!',
    tip: 'Mount Side & Rear Rails, anchor with heavy Shields, and charge straight in with Knights!',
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
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: null
  },
  {
    // Stage 5: Royal Cannon Battery (740g CPU cheat!) — Unlocks Cannon
    // 2× cannon (280) + 2× shield (180) + 2× archer (160) + 6× rail (120) = 740g
    id: 'heavy-phalanx',
    stage: 5,
    name: 'Royal Cannon Battery',
    author: 'Dumpling Gunners',
    difficulty: 'Firepower',
    stars: 3,
    unlocksComponent: 'cannon',
    allowOverBudget: true,
    tagline: 'Twin recoil-braced Cannons and Archers pounding your deck across open water!',
    tip: 'Use Shields + Bombers to scatter their gunners, or rush their flanks with Knights!',
    deck: [
      { type: 'shield', col: 1, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'archer', col: 0, row: 2 },
      { type: 'cannon', col: 1, row: 2 },
      { type: 'cannon', col: 3, row: 2 },
      { type: 'archer', col: 4, row: 2 },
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
    // Stage 6: Fun Formation — Shadow Clan Ambush (830g CPU cheat!) — Unlocks Shadow Ninja
    // 3× ninja (300) + 2× shield (180) + 1× swordsman (70) + 2× bomber (240) + 2× rail (40) = 830g
    id: 'corner-citadel',
    stage: 6,
    name: 'Shadow Clan Ambush',
    author: 'Midnight Shinobi',
    difficulty: 'Ambush',
    stars: 4,
    unlocksComponent: 'ninja',
    allowOverBudget: true,
    tagline: 'Three Shadow Ninjas vault over your front wall on clash while Shields & Twin Bombers hold their deck!',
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
    // Stage 7: Siege Juggernaut (830g CPU cheat!)
    // 1× ram (70) + 3× shield (270) + 2× bomber (240) + 1× cannon (140) + 1× barricade (30) + 4× rail (80) = 830g
    id: 'storm-raiders',
    stage: 7,
    name: 'Siege Juggernaut',
    author: 'Squall Squadron',
    difficulty: 'Elite',
    stars: 4,
    allowOverBudget: true,
    tagline: 'An armored triple-Shield fortress backed by Twin Bombers, a center Cannon, and a Ram!',
    tip: 'Vault Shadow Ninjas right over their triple Shield wall to dismantle their artillery!',
    deck: [
      { type: 'shield', col: 1, row: 0 },
      { type: 'shield', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'barricade', col: 0, row: 1 },
      { type: 'bomber', col: 1, row: 2 },
      { type: 'cannon', col: 2, row: 2 },
      { type: 'bomber', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 2 },
      { edge: 'right', index: 2 },
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 2 }
    ],
    ram: { col: 2 }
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
  }
];

// Starter formation using ONLY starter-unlocked components (320g spent, 380g left to customize)
export const DEFAULT_PLAYER_RAFT: RaftBuild = {
  name: 'My First Raft',
  deck: [
    { type: 'swordsman', col: 1, row: 0 },
    { type: 'swordsman', col: 2, row: 0 },
    { type: 'swordsman', col: 3, row: 0 },
    { type: 'barricade', col: 2, row: 1 },
    { type: 'archer', col: 2, row: 2 },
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
