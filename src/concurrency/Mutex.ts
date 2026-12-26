import { CancellationError } from './CancellationError.ts';
import type { ConcurrencyError } from './ConcurrencyError.ts';
import { LockError } from './LockError.ts';
import type { MutexWaiter } from './MutexWaiter.ts';
import type { Task } from './Task.ts';

/**
 * `[CONC-SYNC-002]`: Non-reentrant mutual exclusion lock guarding a value of type `T`.
 * Re-acquiring from the same task or releasing without ownership raises `LockError`.
 */
export class Mutex<T> {
  private value: T;
  private holderTaskId: number | null = null;
  private readonly waiters: MutexWaiter[] = [];

  constructor(initial: T) {
    this.value = initial;
  }

  get isLocked(): boolean {
    return this.holderTaskId !== null;
  }

  get holder(): number | null {
    return this.holderTaskId;
  }

  getGuarded(): T {
    return this.value;
  }

  setGuarded(value: T): void {
    this.value = value;
  }

  /**
   * Acquires the mutex for `task` or blocks `task` until released.
   * - Raises `CancellationError` if `task` is already cancelled (`[CONC-CAN-001]`).
   * - Raises `LockError` if `task` already holds this mutex (`[CONC-SYNC-002]`).
   */
  acquireOrBlock(
    task: Task<unknown>,
    onWake: (err: ConcurrencyError | null) => void,
  ): 'acquired' | 'blocked' {
    task.checkCancelled();
    if (this.holderTaskId === task.id) {
      throw new LockError(`Task #${task.id} attempted non-reentrant re-acquisition of Mutex`);
    }
    if (this.holderTaskId === null) {
      this.holderTaskId = task.id;
      return 'acquired';
    }
    const waiter: MutexWaiter = { task, onWake };
    this.waiters.push(waiter);
    task.cancelWakeHook = () => {
      const idx = this.waiters.indexOf(waiter);
      if (idx >= 0) this.waiters.splice(idx, 1);
      onWake(new CancellationError(`Task #${task.id} cancelled while waiting on Mutex`));
    };
    task.scheduler.blockTask(task, 'mutex-lock');
    return 'blocked';
  }

  /**
   * Releases the mutex held by `task` and transfers ownership to the next waiter (FIFO).
   * Raises `LockError` if `task` does not currently hold the mutex.
   */
  release(task: Task<unknown>): void {
    if (this.holderTaskId !== task.id) {
      throw new LockError(
        `Task #${task.id} attempted to unlock Mutex held by ${this.holderTaskId === null ? 'nobody' : `Task #${this.holderTaskId}`}`,
      );
    }
    while (this.waiters.length > 0) {
      const next = this.waiters.shift()!;
      next.task.cancelWakeHook = null;
      if (next.task.isCancelled) {
        next.onWake(new CancellationError(`Task #${next.task.id} cancelled before acquiring Mutex`));
        continue;
      }
      this.holderTaskId = next.task.id;
      next.onWake(null);
      return;
    }
    this.holderTaskId = null;
  }
}
