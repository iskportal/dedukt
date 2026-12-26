import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevel } from './KLevel.ts';
import type { KSort } from './KSort.ts';

export interface KElim {
  readonly kind: 'Elim';
  /** Name of the inductive block in `Σ_g`. */
  readonly blockName: string;
  /** Index into the block's ordered closure `N(I)` (0..families.length-1 are declared families). */
  readonly memberIndex: number;
  /** Explicit universe level arguments instantiating the block's `levelParams`. */
  readonly levels: readonly KLevel[];
  /** Explicit motive sort `s_m` (`Prop` or `Type_ℓ`, checked by [KERN-ELIM-001]). */
  readonly motiveSort: KSort;
  readonly span?: SourceSpan;
}
