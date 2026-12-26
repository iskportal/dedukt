import type { SourceSpan } from '../diagnostics/index.ts';
import type { Variance } from './Variance.ts';
import type { TypeExpr } from './TypeExpr.ts';

// ============================================================================
// Type Expressions
// ============================================================================

export interface TypeArg {
  readonly kind: 'TypeArg';
  readonly variance: Variance | null;
  readonly type: TypeExpr;
  readonly span: SourceSpan;
}
