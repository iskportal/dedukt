import type { SourceSpan } from '../diagnostics/index.ts';
import type { UniverseLevel } from './UniverseLevel.ts';

export interface UniverseConstraint {
  readonly lhs: UniverseLevel;
  readonly rhs: UniverseLevel;
  /** True for strict `<` (`lhs + 1 <= rhs`), false/omitted for `<=`. */
  readonly strict?: boolean;
  readonly span: SourceSpan;
}
