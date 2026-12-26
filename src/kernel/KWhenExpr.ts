import type { SourceSpan } from '../diagnostics/index.ts';
import type { KSort, KTerm } from './index.ts';
import type { KWhenBranch } from './KWhenBranch.ts';

export interface KWhenExpr {
  readonly scrutinee: KTerm;
  /** Expected result type `R` in the enclosing context `ctx` (or dependent `motive : Π Δ_I. I -> s_m`). */
  readonly resultType: KTerm;
  readonly motiveSort: KSort;
  readonly branches: readonly KWhenBranch[];
  readonly span?: SourceSpan;
}
