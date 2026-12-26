import type { KLevel } from './KLevel.ts';
import type { KSort } from './KSort.ts';
import type { KTerm } from './KTerm.ts';
import type { KParamBinder } from './KParamBinder.ts';

/**
 * A member `J ∈ N(I)` of a compiled inductive block's nested closure ([KERN-NEST-001]).
 * Members `0 .. families.length - 1` are the declared families `I_j`;
 * members `>= families.length` are nested instances `G \bar C`.
 */
export interface KClosureMember {
  readonly memberIndex: number;
  readonly isNested: boolean;
  /** Underlying inductive family name (`I_j` for direct, `G` for nested `G \bar C`). */
  readonly headIndName: string;
  /** Explicit universe levels passed to `G` (for direct members, the block's `levelParams` as vars). */
  readonly headLevels: readonly KLevel[];
  /** Parameter arguments `\bar C` passed to `G` under `Δ_P` (for direct members, `dom(Δ_P)`). */
  readonly headParams: readonly KTerm[];
  /** Index telescope `Δ_J` under `Δ_P`. */
  readonly indices: readonly KParamBinder[];
  /** Sort of `J` (`Prop` or `Type_ℓ`). */
  readonly sort: KSort;
}
