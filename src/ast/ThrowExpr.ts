import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

export interface ThrowExpr {
  readonly kind: 'ThrowExpr';
  readonly value: Expr;
  readonly span: SourceSpan;
}
