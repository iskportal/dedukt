import type { SourceSpan } from '../diagnostics/index.ts';
import type { WitnessCandidate } from './WitnessCandidate.ts';

export interface WitnessResolveOptions {
  readonly span: SourceSpan;
  /** [PROP-WIT-003]: Explicit witness bypasses tier search completely. */
  readonly explicitWitness?: WitnessCandidate;
}
