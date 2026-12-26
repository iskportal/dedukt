import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KSplice {
  readonly kind: 'Splice';
  readonly expr: KTerm;
  readonly span?: SourceSpan;
}
