import type { SourceSpan } from '../diagnostics/index.ts';

export interface KUnit {
  readonly kind: 'Unit';
  readonly span?: SourceSpan;
}
