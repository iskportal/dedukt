import type { SourceSpan } from '../diagnostics/index.ts';
import type { Ident } from './Ident.ts';
import type { Expr } from './Expr.ts';

/** Mutable reassignment statement: `target <- value;`. */
export interface AssignStmt {
  readonly kind: 'AssignStmt';
  readonly target: Ident;
  readonly value: Expr;
  readonly span: SourceSpan;
}
