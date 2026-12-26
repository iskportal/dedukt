import { CancellationError } from './CancellationError.ts';
import type { TaskStatus } from './TaskStatus.ts';
import type { TaskOutcome } from './TaskOutcome.ts';
import type { TaskWaiter } from './TaskWaiter.ts';
import type { TaskScope } from './TaskScope.ts';
import type { Scheduler } from './Scheduler.ts';

/**
 * `[CONC-TASK-001..003]`, `[CONC-CAN-001..002]`:
 * Unit of structured concurrency executing cooperatively on a `Scheduler`.
 */
export class Task<T = unknown> {
  readonly id: number;
  readonly name: string;
  readonly scope: TaskScope | null;
  readonly scheduler: Scheduler;

  status: TaskStatus = 'runnable';
  outcome: TaskOutcome<T> | null = null;
  explicitlyCancelled = false;
  readonly childFailureCancelledScopes = new Set<number>();
  readonly openScopes = new Set<TaskScope>();
  readonly awaitWaiters: TaskWaiter<T>[] = [];

  /**
   * Hook installed while this task is blocked on a cancellable wait queue
   * (`await`, `Channel.send`, `Channel.receive`, `Mutex.acquire`).
   * Not installed during `TaskScope` child draining so `[CONC-TASK-003]` is preserved.
   */
  cancelWakeHook: (() => void) | null = null;

  /** Opaque per-task execution state owned by the abstract machine. */
  runtimeState: unknown = null;

  constructor(
    id: number,
    name: string,
    scope: TaskScope | null,
    scheduler: Scheduler,
    runtimeState: unknown = null,
  ) {
    this.id = id;
    this.name = name;
    this.scope = scope;
    this.scheduler = scheduler;
    this.runtimeState = runtimeState;
  }

  /**
   * True if this task was explicitly cancelled (which is sticky even after
   * catching `CancellationError` per `[CONC-CAN-001]`) or temporarily flagged
   * because a child in one of its open scopes failed (cleared when that scope
   * closes per Ch. 32.4).
   */
  get isCancelled(): boolean {
    return this.explicitlyCancelled || this.childFailureCancelledScopes.size > 0;
  }

  get isFinished(): boolean {
    return (
      this.status === 'completed' ||
      this.status === 'failed' ||
      this.status === 'cancelled'
    );
  }

  /** `[CONC-CAN-001]`: Cooperative cancellation point. */
  checkCancelled(): void {
    if (this.isCancelled) {
      throw new CancellationError(`Task #${this.id} (${this.name}) was cancelled`);
    }
  }

  /**
   * `[CONC-CAN-001..002]`: Marks this task as explicitly cancelled, propagates
   * cancellation to all tasks in any open scopes it owns, and wakes it if
   * blocked at a cancellable wait point.
   */
  cancel(): void {
    const wasExplicit = this.explicitlyCancelled;
    this.explicitlyCancelled = true;
    if (!wasExplicit) {
      this.scheduler.recordEvent(this.id, 'cancel', this.name);
    }

    // [CONC-CAN-002]: Cancelling a task cancels the tasks of the scopes it has open.
    for (const openScope of this.openScopes) {
      openScope.cancelChildren();
    }

    if (this.status === 'blocked' && this.cancelWakeHook !== null) {
      const hook = this.cancelWakeHook;
      this.cancelWakeHook = null;
      hook();
    }
  }

  /**
   * Ch. 32.4: Flags a scope owner because a child in `scopeId` failed with a
   * non-`CancellationError`. Cleared by `unflagChildFailure(scopeId)` when that
   * scope closes.
   */
  flagChildFailure(scopeId: number): void {
    this.childFailureCancelledScopes.add(scopeId);
    for (const openScope of this.openScopes) {
      if (openScope.id !== scopeId) {
        openScope.cancelChildren();
      }
    }
    if (this.status === 'blocked' && this.cancelWakeHook !== null) {
      const hook = this.cancelWakeHook;
      this.cancelWakeHook = null;
      hook();
    }
  }

  /** Ch. 32.4: Unflags scope owner when `scopeId` closes. */
  unflagChildFailure(scopeId: number): void {
    this.childFailureCancelledScopes.delete(scopeId);
  }

  complete(value: T): void {
    if (this.isFinished) return;
    this.cancelWakeHook = null;
    this.status = 'completed';
    this.outcome = { kind: 'value', value };
    this.scheduler.recordEvent(this.id, 'complete', this.name);
    this.notifyWaiters(this.outcome);
    if (this.scope) {
      this.scope.onChildFinished(this, this.outcome, false);
    }
  }

  fail(error: unknown, isCancellation = false): void {
    if (this.isFinished) return;
    this.cancelWakeHook = null;
    this.status = isCancellation ? 'cancelled' : 'failed';
    this.outcome = { kind: 'error', error, isCancellation };
    this.scheduler.recordEvent(this.id, isCancellation ? 'cancel' : 'fail', this.name);
    this.notifyWaiters(this.outcome);
    if (this.scope) {
      this.scope.onChildFinished(this, this.outcome, isCancellation);
    }
  }

  /**
   * Registers a task awaiting this task's completion (`[CONC-EXN-003]`).
   * Returns `true` if already finished (invoking `onWake` immediately), or
   * `false` if `waiterTask` was queued and blocked.
   */
  registerAwaiter(
    waiterTask: Task<unknown>,
    onWake: (outcome: TaskOutcome<T>) => void,
    onCancel: () => void,
  ): boolean {
    if (this.isFinished && this.outcome !== null) {
      onWake(this.outcome);
      return true;
    }
    const waiter: TaskWaiter<T> = { task: waiterTask, onWake };
    this.awaitWaiters.push(waiter);
    waiterTask.cancelWakeHook = () => {
      const idx = this.awaitWaiters.indexOf(waiter);
      if (idx >= 0) this.awaitWaiters.splice(idx, 1);
      onCancel();
    };
    this.scheduler.blockTask(waiterTask, `await#${this.id}`);
    return false;
  }

  private notifyWaiters(outcome: TaskOutcome<T>): void {
    const waiters = this.awaitWaiters.splice(0, this.awaitWaiters.length);
    for (const w of waiters) {
      w.task.cancelWakeHook = null;
      w.onWake(outcome);
    }
  }
}
