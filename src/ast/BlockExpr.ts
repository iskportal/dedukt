import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';
import type { Stmt } from './Stmt.ts';

export interface BlockExpr {
  readonly kind: 'BlockExpr';
  readonly stmts: Stmt[];
  readonly result: Expr;
  readonly span: SourceSpan;
}
