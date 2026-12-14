// Ultra-fast deterministic Tactical Linear Perceptron (7 -> 1, 7 floats per role) for target scoring.
// Evolved via scripts/train-ai.mjs: matches/beats both 7->6->1 tanh (55w) and 7->3->1 ReLU (28w)
// at 8.8x faster inference (34 ns/call, zero Math.tanh, zero per-call allocations).
// Strictly blind to enemy unit types (no Shield/Cannon/etc. IDs) so Shields & Walls preserve counterplay.

export const NN_INPUTS = 7;
export const NN_WEIGHT_COUNT = NN_INPUTS; // 7 floats per role

export type TacticalRole = 'melee' | 'archer' | 'bomber' | 'cannon';

export interface TacticalNetWeights {
  melee: readonly number[];
  archer: readonly number[];
  bomber: readonly number[];
  cannon: readonly number[];
}

export interface TargetFeatures {
  /** Normalized distance to target (0..1) */
  distNorm: number;
  /** Remaining HP ratio (0..1) */
  hpRatio: number;
  /** Remaining absolute HP / 200 (clamped 0..1.5) */
  absHpNorm: number;
  /** 1 if enemy is boarding attacker's home raft, else 0 */
  isBoarder: number;
  /** 1 if enemy is near an unrailed/open deck rim (ring-out chance), else 0 */
  nearOpenEdge: number;
  /** Normalized count of enemy soldiers clustered within splash radius (0..1) */
  clusterNorm: number;
  /** 1 if target is the Captain's Cabin, else 0 */
  isCabin: number;
}

/**
 * Zero-allocation, branchless deterministic forward pass (7 multiplies + 6 adds).
 */
export function evalTacticalNetFast(
  w: readonly number[],
  x0: number,
  x1: number,
  x2: number,
  x3: number,
  x4: number,
  x5: number,
  x6: number
): number {
  return w[0] * x0 + w[1] * x1 + w[2] * x2 + w[3] * x3 + w[4] * x4 + w[5] * x5 + w[6] * x6;
}

/**
 * Object-based convenience wrapper for tests & analysis.
 */
export function evalTacticalNet(weights: readonly number[], f: TargetFeatures): number {
  return evalTacticalNetFast(
    weights,
    f.distNorm,
    f.hpRatio,
    f.absHpNorm,
    f.isBoarder,
    f.nearOpenEdge,
    f.clusterNorm,
    f.isCabin
  );
}

export function soldierToTacticalRole(type: string): TacticalRole {
  if (type === 'archer') return 'archer';
  if (type === 'bomber') return 'bomber';
  if (type === 'cannon') return 'cannon';
  return 'melee';
}

// Evolved via deterministic Evolution Strategies (scripts/train-ai.mjs --arch=linear):
// 75.0% mirror-match WR (8W-5D-1L) and 73.6% overall WR (24W-5D-7L, +23.4% Cabin HP margin)
// vs strict-order baseline, strictly blind to enemy unit types and respecting Wall/Reach/Boarder guardrails.
// Feature order: [distNorm, hpRatio, absHpNorm, isBoarder, nearOpenEdge, clusterNorm, isCabin]
export const DEFAULT_TACTICAL_WEIGHTS: TacticalNetWeights = {
  melee:  [-1.119, -0.734, -0.405, 1.229,  0.800, -0.169, -0.318],
  archer: [-0.400, -1.185, -1.470, 2.126, -0.409,  0.219, -1.061],
  bomber: [-0.400, -0.400, -0.100, 0.800,  0.700,  1.600, -0.300],
  cannon: [-0.738, -1.001, -0.020, 1.311,  0.907,  1.409, -0.200]
};
