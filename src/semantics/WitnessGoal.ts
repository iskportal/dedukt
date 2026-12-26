import type { Type } from './index.ts';

// ============================================================================
// Witness Goals, Candidates & Tiers
// ============================================================================

export interface WitnessGoal {
  readonly property: string;
  readonly args: readonly Type[];
}
