import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevel } from './KLevel.ts';

/**
 * Explicit universe level constraint: `lhs <= rhs`, or `lhs + 1 <= rhs` when `strict` is true
 * ([KERN-UNIV-001]).
 */
export interface KLevelConstraint {
  readonly lhs: KLevel;
  readonly rhs: KLevel;
  readonly strict?: boolean;
  readonly span?: SourceSpan;
}
