import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KPair {
  readonly kind: 'Pair';
  readonly sigmaType: KTerm;
  readonly first: KTerm;
  readonly second: KTerm;
  readonly span?: SourceSpan;
}
