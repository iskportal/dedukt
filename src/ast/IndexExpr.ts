import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

export interface IndexExpr {
  readonly kind: 'IndexExpr';
  readonly receiver: Expr;
  readonly indices: Expr[];
  readonly span: SourceSpan;
}
