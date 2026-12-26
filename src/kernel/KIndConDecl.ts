import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './KTerm.ts';
import type { KParamBinder } from './KParamBinder.ts';

/** One constructor `c_i : Π Δ_P. Π (a_1:B_1)...(a_m:B_m). I_{j_i} dom(Δ_P) \bar t_i`. */
export interface KIndConDecl {
  readonly name: string;
  readonly familyName: string;
  /** Constructor argument telescope under `Δ_P`. */
  readonly args: readonly KParamBinder[];
  /** Result index terms `\bar t_i` under `Δ_P, a_0, ..., a_{m-1}` matching `Δ_{j_i}`. */
  readonly resultIndices: readonly KTerm[];
  readonly span?: SourceSpan;
}
