import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

export interface ReturnExpr {
  readonly kind: 'ReturnExpr';
  readonly value: Expr | null;
  readonly span: SourceSpan;
}
