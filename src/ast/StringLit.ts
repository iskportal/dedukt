import type { SourceSpan } from '../diagnostics/index.ts';

export interface StringLit {
  readonly kind: 'StringLit';
  readonly raw: string;
  readonly value: string;
  readonly multiline: boolean;
  readonly span: SourceSpan;
}
