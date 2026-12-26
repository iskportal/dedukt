import type { SourceSpan } from '../diagnostics/index.ts';
import type { AtomicTerm } from './AtomicTerm.ts';

export interface RightMaxConstraint {
  readonly lhs: AtomicTerm;
  readonly rhsBranches: readonly AtomicTerm[];
  readonly span: SourceSpan;
}
