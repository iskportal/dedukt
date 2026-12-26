import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeExpr } from './TypeExpr.ts';

export interface ProductType {
  readonly kind: 'ProductType';
  readonly fields: TypeExpr[];
  readonly span: SourceSpan;
}
