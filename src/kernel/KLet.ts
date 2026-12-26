import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';

export interface KLet {
  readonly kind: 'Let';
  readonly name?: string;
  readonly type: KTerm;
  readonly value: KTerm;
  readonly body: KTerm;
  readonly span?: SourceSpan;
}
