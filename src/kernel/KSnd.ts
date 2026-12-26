import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KSnd {
  readonly kind: 'Snd';
  readonly pair: KTerm;
  readonly span?: SourceSpan;
}
