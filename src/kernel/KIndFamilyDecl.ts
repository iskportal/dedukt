import type { SourceSpan } from '../diagnostics/index.ts';
import type { KSort } from './KSort.ts';
import type { KParamBinder } from './KParamBinder.ts';

/** One inductive family `I_j : Π Δ_j. s_j` inside a mutual/simple block (Ch. 24.6). */
export interface KIndFamilyDecl {
  readonly name: string;
  /** Index telescope `Δ_j` under `Δ_P`. */
  readonly indices: readonly KParamBinder[];
  /** Result sort `s_j` (`Prop` or `Type_ℓ`). */
  readonly sort: KSort;
  readonly span?: SourceSpan;
}
