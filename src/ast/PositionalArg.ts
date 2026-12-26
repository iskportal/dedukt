import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

// ============================================================================
// Call Arguments
// ============================================================================

export interface PositionalArg {
  readonly kind: 'PositionalArg';
  readonly value: Expr;
  readonly span: SourceSpan;
}
