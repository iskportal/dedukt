import type { SchedulerPolicy } from '../concurrency/index.ts';

/** Configuration options for creating a persistent `DeduktSession`. */
export interface SessionOptions {
  readonly file?: string;
  readonly rootDir?: string;
  readonly proof?: boolean;
  readonly comptime?: boolean;
  readonly schedulerSeed?: number;
  readonly schedulerPolicy?: SchedulerPolicy;
  readonly schedulerQuantum?: number;
}
