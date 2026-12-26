import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevelConstraint } from './KLevelConstraint.ts';
import type { KParamBinder } from './KParamBinder.ts';
import type { KIndFamilyDecl } from './KIndFamilyDecl.ts';
import type { KIndConDecl } from './KIndConDecl.ts';

/** Inductive block declaration submitted to `declareInductiveBlock` (Ch. 24.6). */
export interface KIndBlockDecl {
  readonly name: string;
  readonly levelParams: readonly string[];
  readonly constraints: readonly KLevelConstraint[];
  /** Shared parameter telescope `Δ_P`. */
  readonly params: readonly KParamBinder[];
  readonly families: readonly KIndFamilyDecl[];
  readonly constructors: readonly KIndConDecl[];
  readonly span?: SourceSpan;
}
