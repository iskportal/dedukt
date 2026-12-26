import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './index.ts';
import type { KPattern } from './KPattern.ts';

export interface KWhenBranch {
  readonly pattern: KPattern;
  /** Optional `Bool`-valued guard (compiled to `elim_Bool` per [TRAN-WHEN-001]). */
  readonly guard?: KTerm;
  /**
   * Body term evaluated under the binders introduced left-to-right by `pattern`
   * (innermost pattern variable is de Bruijn `#0`).
   */
  readonly body: KTerm;
  readonly span?: SourceSpan;
}
