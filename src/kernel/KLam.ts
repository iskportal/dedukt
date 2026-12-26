import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KLam {
  readonly kind: 'Lam';
  readonly paramName?: string;
  readonly domain: KTerm;
  readonly body: KTerm;
  readonly span?: SourceSpan;
}
