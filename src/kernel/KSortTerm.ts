import type { SourceSpan } from '../diagnostics/index.ts';
import type { KSort } from './KSort.ts';

export interface KSortTerm {
  readonly kind: 'Sort';
  readonly sort: KSort;
  readonly span?: SourceSpan;
}
