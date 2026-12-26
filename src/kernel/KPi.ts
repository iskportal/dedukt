import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KPi {
  readonly kind: 'Pi';
  readonly paramName?: string;
  readonly domain: KTerm;
  readonly codomain: KTerm;
  readonly span?: SourceSpan;
}
