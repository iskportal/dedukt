import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KApp {
  readonly kind: 'App';
  readonly fn: KTerm;
  readonly arg: KTerm;
  readonly span?: SourceSpan;
}
