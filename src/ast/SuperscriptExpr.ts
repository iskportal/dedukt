import type { SourceSpan } from '../diagnostics/index.ts';
import type { CallArg } from './CallArg.ts';
import type { Expr } from './Expr.ts';

/**
 * [PATL-FIX-001], [EXPR-SCR-001], O4: Surface superscript attachment `e^{args}`.
 * Superscripts always require braces (O4).
 */
export interface SuperscriptExpr {
  readonly kind: 'SuperscriptExpr';
  readonly base: Expr;
  readonly args: CallArg[];
  readonly span: SourceSpan;
}
