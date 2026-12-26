import type { Effect } from '../ast/index.ts';
import type { Type } from './index.ts';

export interface InstantiationResult {
  readonly typeSolutions: ReadonlyMap<string, Type>;
  readonly effectSolutions: ReadonlyMap<string, ReadonlySet<Effect>>;
  readonly instantiatedParams: readonly Type[];
  readonly instantiatedReturn: Type;
  readonly instantiatedEffects: ReadonlySet<Effect>;
  readonly postponedIndices: readonly number[];
}
