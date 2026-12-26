import type { Task } from './Task.ts';
import type { ConcurrencyError } from './ConcurrencyError.ts';

export interface ChannelSendWaiter<T> {
  readonly task: Task<unknown>;
  readonly value: T;
  readonly onWake: (err: ConcurrencyError | null) => void;
}
