import type { Task } from './Task.ts';
import type { ConcurrencyError } from './ConcurrencyError.ts';
import type { OptionResult } from './OptionResult.ts';

export interface ChannelReceiveWaiter<T> {
  readonly task: Task<unknown>;
  readonly onWake: (result: OptionResult<T>, err: ConcurrencyError | null) => void;
}
