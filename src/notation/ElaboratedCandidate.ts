import type { Expr } from '../ast/index.ts';

// ============================================================================
// Milestone M9 — Pass-2 Pattern Matching, Juxtaposition & Multi-Token
// Segmentation (Ch. 21 Steps 1-5, [ELAB-JUX-001], [ELAB-ALT-001])
// ============================================================================

export interface ElaboratedCandidate {
  readonly expr: Expr;
  readonly type: string | null;
}
