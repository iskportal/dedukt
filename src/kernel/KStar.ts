import type { SourceSpan } from '../diagnostics/index.ts';

export interface KStar {
  readonly kind: 'Star';
  readonly span?: SourceSpan;
}
