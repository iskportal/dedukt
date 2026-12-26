import type { KTerm } from './KTerm.ts';
import type { KParamBinder } from './KParamBinder.ts';

/**
 * Recursive argument descriptor for a constructor in `N(I)`:
 * `a_{argIndex} : Π \bar y : \bar Y. J_{targetMemberIndex} \bar u`.
 */
export interface KRecArgSpec {
  readonly argIndex: number;
  readonly targetMemberIndex: number;
  /** Higher-order binder telescope `\bar Y` (empty for first-order recursion). */
  readonly binderTypes: readonly KParamBinder[];
  /** Index arguments `\bar u` to `J_{targetMemberIndex}` under `Δ_P, a_0..a_{k-1}, \bar y`. */
  readonly indexArgs: readonly KTerm[];
}
