import type { SourceSpan } from '../diagnostics/index.ts';
import type { WitnessGoal } from './WitnessGoal.ts';

export interface WitnessCandidate {
  readonly id: string;
  readonly name: string;
  /** Universally quantified type variable names (e.g. ['T']). */
  readonly typeParams: readonly string[];
  readonly premises: readonly WitnessGoal[];
  readonly conclusion: WitnessGoal;
  readonly span: SourceSpan;
}
