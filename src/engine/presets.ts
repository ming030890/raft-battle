import type { PresetRaft, RaftBuild } from './types.ts';

// All 8 rival battle rafts spend exactly 700g (excluding free mandatory Captain's Cabin)
// Deck coordinates: col 0..4 (left..right), row 0..3 (0 = front prow, 3 = rear stern)
export const PRESETS: PresetRaft[] = [
  {
    // 4× swordsman (280) + 2× knight (220) + 1× shield (90) + 1× ram (70) + 2× rail (40) = 700g
    id: 'boarding-rush',
    stage: 1,
    name: 'Boarding Rush',
    author: 'Clover Deckhands',
    difficulty: 'Rush',
    stars: 1,
    tagline: 'Prow Battering Ram + frontline Swordsmen & Knights storming straight aboard!',
    tip: 'Use Barricades and Bombers to blast boarders right off your unrailed flanks!',
    deck: [
      { type: 'swordsman', col: 0, row: 0 },
      { type: 'knight', col: 1, row: 0 },
      { type: 'shield', col: 2, row: 0 },
      { type: 'knight', col: 3, row: 0 },
      { type: 'swordsman', col: 4, row: 0 },
      { type: 'swordsman', col: 1, row: 1 },
      { type: 'swordsman', col: 3, row: 1 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 0 },
      { edge: 'right', index: 0 }
    ],
    ram: { col: 2 }
  },
  {
    // 1× ram (70) + 2× knight (220) + 2× shield (180) + 1× bomber (120) + 1× swordsman (70) + 2× rail (40) = 700g
    id: 'battering-ram',
    stage: 2,
    name: 'Battering Ram',
    author: 'Iron Prow Crew',
    difficulty: 'Impact',
    stars: 2,
    tagline: 'Heavy shock collisions backed by Twin Shields, charging Knights & a Bomber!',
    tip: 'Place a front Barricade opposing their Ram to soften Cabin shock, and rail your sides!',
    deck: [
      { type: 'knight', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'knight', col: 4, row: 0 },
      { type: 'bomber', col: 2, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 3 }
    ],
    ram: { col: 2 }
  },
  {
    // 2× cannon (280) + 2× archer (160) + 1× shield (90) + 1× swordsman (70) + 5× rail (100) = 700g
    id: 'artillery-fortress',
    stage: 3,
    name: 'Artillery Fortress',
    author: 'Dumpling Gunners',
    difficulty: 'Firepower',
    stars: 2,
    tagline: 'Twin recoil-braced Cannons and Archers pounding decks across open water!',
    tip: 'Close the distance with Shield Bearers and Knights before heavy Cannons shred your Cabin!',
    deck: [
      { type: 'shield', col: 2, row: 0 },
      { type: 'swordsman', col: 1, row: 1 },
      { type: 'archer', col: 0, row: 2 },
      { type: 'cannon', col: 1, row: 2 },
      { type: 'cannon', col: 3, row: 2 },
      { type: 'archer', col: 4, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 2 },
      { edge: 'right', index: 2 },
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 2 },
      { edge: 'rear', index: 3 }
    ],
    ram: null
  },
  {
    // 2× bomber (240) + 1× archer (80) + 1× shield (90) + 2× swordsman (140) + 3× barricade (90) + 3× rail (60) = 700g
    id: 'blast-trap',
    stage: 4,
    name: 'Blast Trap',
    author: 'Popcorn Corsairs',
    difficulty: 'Knockback',
    stars: 3,
    tagline: 'Wall-funneled deck with Twin Popcorn Bombers blasting invaders straight into the sea!',
    tip: 'Mount side & rear Rails to stay aboard and bring heavy Shields to shrug off blasts!',
    deck: [
      { type: 'barricade', col: 0, row: 0 },
      { type: 'swordsman', col: 1, row: 0 },
      { type: 'shield', col: 2, row: 0 },
      { type: 'swordsman', col: 3, row: 0 },
      { type: 'barricade', col: 4, row: 0 },
      { type: 'barricade', col: 2, row: 1 },
      { type: 'bomber', col: 0, row: 2 },
      { type: 'archer', col: 2, row: 2 },
      { type: 'bomber', col: 4, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'rear', index: 0 },
      { edge: 'rear', index: 2 },
      { edge: 'rear', index: 4 }
    ],
    ram: null
  },
  {
    // 3× shield (270) + 2× archer (160) + 1× cannon (140) + 1× barricade (30) + 5× rail (100) = 700g
    id: 'heavy-phalanx',
    stage: 5,
    name: 'Heavy Phalanx',
    author: 'Pudding Armada',
    difficulty: 'Tanky',
    stars: 3,
    tagline: 'Immovable triple Shield front shielding dual Archers and a center Cannon.',
    tip: 'Shields block arrows — use Bombers, Ram shockwaves, or flank Knights to break through!',
    deck: [
      { type: 'shield', col: 1, row: 0 },
      { type: 'shield', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'barricade', col: 0, row: 1 },
      { type: 'archer', col: 1, row: 1 },
      { type: 'archer', col: 3, row: 1 },
      { type: 'cannon', col: 2, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 1 },
      { edge: 'right', index: 1 },
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 2 },
      { edge: 'rear', index: 3 }
    ],
    ram: null
  },
  {
    // 1× cannon (140) + 2× bomber (240) + 2× shield (180) + 2× barricade (60) + 4× rail (80) = 700g
    id: 'corner-citadel',
    stage: 6,
    name: 'Corner Citadel',
    author: 'Asymmetric Guild',
    difficulty: 'Tricky',
    stars: 4,
    tagline: 'Off-center Cabin tucked in the right stern bunker behind Barricades & explosive defense!',
    tip: 'Load your assault directly onto the right flank to smash their off-center Cabin!',
    deck: [
      { type: 'shield', col: 1, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'barricade', col: 4, row: 0 },
      { type: 'barricade', col: 3, row: 1 },
      { type: 'cannon', col: 0, row: 2 },
      { type: 'bomber', col: 1, row: 2 },
      { type: 'bomber', col: 2, row: 2 },
      { type: 'cabin', col: 4, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 2 },
      { edge: 'right', index: 2 },
      { edge: 'rear', index: 0 },
      { edge: 'rear', index: 2 }
    ],
    ram: null
  },
  {
    // 1× ram (70) + 2× shield (180) + 2× knight (220) + 1× bomber (120) + 1× swordsman (70) + 2× rail (40) = 700g
    id: 'storm-raiders',
    stage: 7,
    name: 'Storm Raiders',
    author: 'Squall Squadron',
    difficulty: 'Balanced',
    stars: 4,
    tagline: 'Prow Ram, Twin Shields, Twin Knights, Swordsman & Popcorn Bomber backed by Rails!',
    tip: 'Punish their short range with braced Cannons and crossfire Archers from behind Barricades!',
    deck: [
      { type: 'knight', col: 0, row: 0 },
      { type: 'shield', col: 1, row: 0 },
      { type: 'swordsman', col: 2, row: 0 },
      { type: 'shield', col: 3, row: 0 },
      { type: 'knight', col: 4, row: 0 },
      { type: 'bomber', col: 2, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 1 },
      { edge: 'right', index: 1 }
    ],
    ram: { col: 2 }
  },
  {
    // 1× ram (70) + 1× cannon (140) + 1× bomber (120) + 1× knight (110) + 1× shield (90) + 1× swordsman (70) + 5× rail (100) = 700g
    id: 'admirals-flagship',
    stage: 8,
    name: "Admiral's Flagship",
    author: 'Grand Admiral Mochi',
    difficulty: 'Boss',
    stars: 5,
    tagline: 'Every tactic combined: Battering Ram, Shield tank, Knight charger, Bomber & braced Cannon!',
    tip: 'Study their Cabin lane and build a tailored counter-raft using Rails & focus fire!',
    deck: [
      { type: 'swordsman', col: 0, row: 0 },
      { type: 'shield', col: 2, row: 0 },
      { type: 'knight', col: 4, row: 0 },
      { type: 'bomber', col: 1, row: 1 },
      { type: 'cannon', col: 3, row: 2 },
      { type: 'cabin', col: 2, row: 3 }
    ],
    rails: [
      { edge: 'left', index: 1 },
      { edge: 'right', index: 2 },
      { edge: 'rear', index: 1 },
      { edge: 'rear', index: 2 },
      { edge: 'rear', index: 3 }
    ],
    ram: { col: 2 }
  }
];

// Simple starter formation (310g spent, leaving 390g for players to explore and customize)
export const DEFAULT_PLAYER_RAFT: RaftBuild = {
  name: 'My First Raft',
  deck: [
    { type: 'swordsman', col: 1, row: 0 },
    { type: 'shield', col: 2, row: 0 },
    { type: 'swordsman', col: 3, row: 0 },
    { type: 'archer', col: 2, row: 2 },
    { type: 'cabin', col: 2, row: 3 }
  ],
  rails: [],
  ram: null
};

export function getPresetByIdOrStage(idOrStage: string | number): PresetRaft | null {
  const num = Number(idOrStage);
  if (Number.isInteger(num) && num >= 1 && num <= PRESETS.length) {
    return PRESETS[num - 1];
  }
  const key = String(idOrStage || '').toLowerCase();
  return PRESETS.find((p) => p.id === key || p.name.toLowerCase() === key) ?? null;
}
