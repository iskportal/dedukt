import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevelConstraint } from './KLevelConstraint.ts';
import type { KTerm } from './KTerm.ts';

/**
 * Global constant or axiom in `Σ_g` (Ch. 24.1, 24.7).
 */
export interface KConstDecl {
  readonly name: string;
  readonly levelParams: readonly string[];
  readonly constraints: readonly KLevelConstraint[];
  readonly type: KTerm;
  readonly value?: KTerm;
  readonly transparent: boolean;
  readonly isPure: boolean;
  readonly isTotal: boolean;
  readonly span?: SourceSpan;
}
