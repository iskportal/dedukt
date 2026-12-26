import type { WitnessCandidate } from './WitnessCandidate.ts';

export interface WitnessTier {
  readonly name: string;
  readonly candidates: readonly WitnessCandidate[];
}
