import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './index.ts';

// ============================================================================
// 1. Dependent Index Unification ([TRAN-WHEN-002], E6006)
// ============================================================================

export interface IndexEquation {
  readonly lhs: KTerm;
  readonly rhs: KTerm;
  readonly span?: SourceSpan;
}
