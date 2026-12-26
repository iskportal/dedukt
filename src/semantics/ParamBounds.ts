import type { Type } from './index.ts';

// ============================================================================
// [GEN-INST-001..005] 5-Step Instantiation & Principal-Solution Solver (O12)
// ============================================================================

export interface ParamBounds {
  readonly equalities: Type[];
  readonly lower: Type[];
  readonly upper: Type[];
}
