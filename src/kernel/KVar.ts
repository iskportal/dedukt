import type { SourceSpan } from '../diagnostics/index.ts';

// ============================================================================
// DeduKt-CIC Kernel Terms (Ch. 24.1 & lean/DeduKt/Kernel.lean)
// ============================================================================

export interface KVar {
  readonly kind: 'Var';
  /** 0-indexed de Bruijn index (0 = innermost binder). */
  readonly index: number;
  readonly span?: SourceSpan;
}
