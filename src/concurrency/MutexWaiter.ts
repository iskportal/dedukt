import type { Task } from './Task.ts';
import type { ConcurrencyError } from './ConcurrencyError.ts';

export interface MutexWaiter {
  readonly task: Task<unknown>;
  readonly onWake: (err: ConcurrencyError | null) => void;
}
