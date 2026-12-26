import type { Type } from './index.ts';
import type { WitnessCandidate } from './WitnessCandidate.ts';

export interface ResolvedWitness {
  readonly candidate: WitnessCandidate;
  readonly tierName: string;
  readonly substitution: ReadonlyMap<string, Type>;
  readonly premiseWitnesses: readonly ResolvedWitness[];
}
