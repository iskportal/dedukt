import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KFst {
  readonly kind: 'Fst';
  readonly pair: KTerm;
  readonly span?: SourceSpan;
}
