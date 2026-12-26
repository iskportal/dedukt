import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

export interface ExprPat {
  readonly kind: 'ExprPat';
  readonly expr: Expr;
  readonly span: SourceSpan;
}
