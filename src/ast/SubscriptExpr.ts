import type { SourceSpan } from '../diagnostics/index.ts';
import type { CallArg } from './CallArg.ts';
import type { Expr } from './Expr.ts';

/**
 * [PATL-FIX-001], [EXPR-SCR-001], O4: Surface subscript attachment `e_{args}`.
 * Subscripts always require braces.
 */
export interface SubscriptExpr {
  readonly kind: 'SubscriptExpr';
  readonly base: Expr;
  readonly args: CallArg[];
  readonly span: SourceSpan;
}
