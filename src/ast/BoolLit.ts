import type { SourceSpan } from '../diagnostics/index.ts';

export interface BoolLit {
  readonly kind: 'BoolLit';
  readonly value: boolean;
  readonly span: SourceSpan;
}
