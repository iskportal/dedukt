import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KQuote {
  readonly kind: 'Quote';
  readonly body: KTerm;
  readonly span?: SourceSpan;
}
