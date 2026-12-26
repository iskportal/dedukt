import type { SourceSpan } from '../diagnostics/index.ts';

export interface UnitType {
  readonly kind: 'UnitType';
  readonly span: SourceSpan;
}
