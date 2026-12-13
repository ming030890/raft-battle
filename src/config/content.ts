import { PRESETS } from '../engine/presets.ts';
import type { RaftBuild } from '../engine/types.ts';

export interface QuickStarter {
  label: string;
  sub: string;
  build: RaftBuild;
}

export const QUICK_STARTERS: readonly QuickStarter[] = [
  {
    label: 'Storm Raiders',
    sub: 'Balanced Ram, Knight, Archers & Bomber with Rails',
    build: {
      name: 'Storm Raiders',
      deck: PRESETS[6].deck.map((it) => ({ ...it })),
      rails: PRESETS[6].rails.map((r) => ({ ...r })),
      ram: PRESETS[6].ram ? { ...PRESETS[6].ram } : null
    }
  },
  {
    label: 'Boarding Rush',
    sub: 'Frontline Swordsmen, Knights & Battering Ram',
    build: {
      name: 'Boarding Rush',
      deck: PRESETS[0].deck.map((it) => ({ ...it })),
      rails: PRESETS[0].rails.map((r) => ({ ...r })),
      ram: PRESETS[0].ram ? { ...PRESETS[0].ram } : null
    }
  },
  {
    label: 'Artillery Fortress',
    sub: 'Rail-braced twin Cannons & Archers',
    build: {
      name: 'Artillery Fortress',
      deck: PRESETS[2].deck.map((it) => ({ ...it })),
      rails: PRESETS[2].rails.map((r) => ({ ...r })),
      ram: PRESETS[2].ram ? { ...PRESETS[2].ram } : null
    }
  },
  {
    label: 'Blast Trap',
    sub: 'Triple Popcorn Bombers & Barricade funnel',
    build: {
      name: 'Blast Trap',
      deck: PRESETS[3].deck.map((it) => ({ ...it })),
      rails: PRESETS[3].rails.map((r) => ({ ...r })),
      ram: PRESETS[3].ram ? { ...PRESETS[3].ram } : null
    }
  }
];

export { PRESETS };
