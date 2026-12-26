import type { KTerm } from './KTerm.ts';

/** A binder in a telescope `Δ_P`, `Δ_j`, or constructor argument list. */
export interface KParamBinder {
  readonly name?: string;
  readonly type: KTerm;
}
