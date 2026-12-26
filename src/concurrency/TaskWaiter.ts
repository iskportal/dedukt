import type { Task } from './Task.ts';
import type { TaskOutcome } from './TaskOutcome.ts';

export interface TaskWaiter<T = unknown> {
  readonly task: Task<unknown>;
  readonly onWake: (outcome: TaskOutcome<T>) => void;
}
