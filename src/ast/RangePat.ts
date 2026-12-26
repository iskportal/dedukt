import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

export interface RangePat {
  readonly kind: 'RangePat';
  readonly collection: Expr;
  readonly span: SourceSpan;
}
