import type { SchedulerEvent } from '../concurrency/index.ts';
import type { Value } from './Value.ts';
import type { Env } from './Env.ts';
import type { Completion } from './Completion.ts';

export interface EvalResult {
  readonly completion: Completion;
  readonly value: Value | null;
  readonly raised: Value | null;
  readonly stdout: readonly string[];
  readonly stderr?: readonly string[];
  readonly steps: number;
  readonly env: Env;
  readonly schedulerTrace?: readonly SchedulerEvent[];
}
