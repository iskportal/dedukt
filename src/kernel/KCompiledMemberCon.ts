import type { KTerm } from './KTerm.ts';
import type { KParamBinder } from './KParamBinder.ts';
import type { KRecArgSpec } from './KRecArgSpec.ts';

/**
 * Compiled constructor of a member `J ∈ N(I)` (either a direct constructor of `I_j`
 * or an instantiated constructor of a nested enclosing family `G \bar C`).
 */
export interface KCompiledMemberCon {
  readonly conName: string;
  /** Underlying inductive family name on `KCon(sourceIndName, conName, levels)`. */
  readonly sourceIndName: string;
  /** Number of parameter arguments carried by `KCon(sourceIndName, conName)` before `args`. */
  readonly sourceParamCount: number;
  readonly memberIndex: number;
  /** Argument telescope under the block's `Δ_P`. */
  readonly args: readonly KParamBinder[];
  /** Result index terms `\bar t` under `Δ_P, args`. */
  readonly resultIndices: readonly KTerm[];
  /** Recursive arguments (in argument order) that receive induction hypotheses. */
  readonly recArgs: readonly KRecArgSpec[];
}
