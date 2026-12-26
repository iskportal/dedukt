import type { SourceSpan } from '../diagnostics/index.ts';

export interface UnitLit {
  readonly kind: 'UnitLit';
  readonly span: SourceSpan;
}
