import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeExpr } from './TypeExpr.ts';

export interface SumType {
  readonly kind: 'SumType';
  readonly variants: TypeExpr[];
  readonly span: SourceSpan;
}
