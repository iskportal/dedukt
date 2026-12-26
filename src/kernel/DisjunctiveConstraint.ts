import type { SourceSpan } from '../diagnostics/index.ts';
import type { AtomicLevelTerm } from './AtomicLevelTerm.ts';

export interface DisjunctiveConstraint {
  readonly lhs: AtomicLevelTerm;
  readonly rhsBranches: readonly AtomicLevelTerm[];
  readonly span: SourceSpan;
}
