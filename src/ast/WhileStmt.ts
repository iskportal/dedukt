import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';
import type { BlockExpr } from './BlockExpr.ts';

/** While loop statement: `while (cond) { body };`. */
export interface WhileStmt {
  readonly kind: 'WhileStmt';
  readonly cond: Expr;
  readonly body: BlockExpr;
  readonly span: SourceSpan;
}
