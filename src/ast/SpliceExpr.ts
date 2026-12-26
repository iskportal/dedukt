import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

/**
 * [SYM-SPLICE-001], O3, Ch. 34.2:
 * Stage-0 splice `splice { metaExpr }` inside a quotation.
 * Requires `metaExpr : Expr<T>` with no implicit lifting (O3).
 */
export interface SpliceExpr {
  readonly kind: 'SpliceExpr';
  readonly metaExpr: Expr;
  readonly span: SourceSpan;
}
