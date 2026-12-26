import type { SchedulerPolicy } from './SchedulerPolicy.ts';

export interface SchedulerOptions {
  /** Deterministic PRNG seed used by `'seeded-random'` policy (default `1`). */
  readonly seed?: number;
  /** Cooperative task-selection policy (default `'round-robin'`). */
  readonly policy?: SchedulerPolicy;
  /** Number of abstract-machine steps per task turn before yielding (default `1`). */
  readonly quantum?: number;
  /** Maximum total steps across all tasks before aborting (default `100_000`). */
  readonly stepLimit?: number;
  /** Whether to record a deterministic execution trace (default `false`). */
  readonly recordTrace?: boolean;
}
