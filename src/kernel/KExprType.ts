import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KExprType {
  readonly kind: 'ExprType';
  readonly inner: KTerm;
  readonly span?: SourceSpan;
}
