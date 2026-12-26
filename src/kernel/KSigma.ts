import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KSigma {
  readonly kind: 'Sigma';
  readonly paramName?: string;
  readonly firstType: KTerm;
  readonly secondType: KTerm;
  readonly span?: SourceSpan;
}
