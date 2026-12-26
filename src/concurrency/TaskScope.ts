import { ConcurrencyError } from './ConcurrencyError.ts';
import { ScopeClosedError } from './ScopeClosedError.ts';
import type { TaskOutcome } from './TaskOutcome.ts';
import type { Task } from './Task.ts';
import type { Scheduler } from './Scheduler.ts';

/**
 * `[CONC-TASK-002..003]`, `[CONC-EXN-001..002]`:
 * Structured concurrency scope owning child tasks.
 * Never exits until all spawned children have finished.
 */
export class TaskScope {
  readonly id: number;
  readonly owner: Task<unknown>;
  readonly scheduler: Scheduler;

  private open = true;
  readonly children = new Set<Task<unknown>>();

  private hasChildError = false;
  private firstChildError: unknown = null;
  private readonly suppressedChildErrors: unknown[] = [];

  private bodyRaisedFirst = false;
  private bodyError: unknown = null;

  private allFinishedWaiter: (() => void) | null = null;

  constructor(id: number, owner: Task<unknown>, scheduler: Scheduler) {
    this.id = id;
    this.owner = owner;
    this.scheduler = scheduler;
    owner.openScopes.add(this);
    scheduler.recordEvent(owner.id, 'scope-open', `scope#${id}`);
  }

  get isOpen(): boolean {
    return this.open;
  }

  get hasActiveChildren(): boolean {
    for (const child of this.children) {
      if (!child.isFinished) return true;
    }
    return false;
  }

  /**
   * `[CONC-TASK-002]`: Spawns a child task belonging to this scope.
   * Raises `ScopeClosedError` if this scope has already exited.
   */
  spawn<T = unknown>(name: string, runtimeState: unknown = null): Task<T> {
    if (!this.open) {
      throw new ScopeClosedError(
        `Cannot spawn task '${name}' on closed TaskScope #${this.id}`,
      );
    }
    const child = this.scheduler.createTask<T>(this, name, runtimeState);
    this.children.add(child as Task<unknown>);
    if (this.owner.isCancelled || this.hasChildError || this.bodyRaisedFirst) {
      child.cancel();
    }
    this.scheduler.enqueue(child as Task<unknown>);
    return child;
  }

  /** Cancels all unfinished children (and recursively their open scopes per `[CONC-CAN-002]`). */
  cancelChildren(): void {
    for (const child of this.children) {
      if (!child.isFinished) {
        child.cancel();
      }
    }
  }

  /**
   * `[CONC-EXN-001]`: Called when the scope body raises an exception.
   * Records body exception if no child had already failed first, and cancels all children.
   */
  onBodyRaised(err: unknown): void {
    if (!this.hasChildError && !this.bodyRaisedFirst) {
      this.bodyRaisedFirst = true;
      this.bodyError = err;
    }
    this.cancelChildren();
  }

  /**
   * `[CONC-EXN-002]`: Called whenever a child task finishes.
   * A non-`CancellationError` failure cancels siblings and flags the scope owner;
   * subsequent non-`CancellationError` failures are attached as suppressed.
   */
  onChildFinished(
    child: Task<unknown>,
    outcome: TaskOutcome<unknown>,
    isCancellationError: boolean,
  ): void {
    if (outcome.kind === 'error' && !isCancellationError) {
      if (!this.hasChildError) {
        this.hasChildError = true;
        this.firstChildError = outcome.error;
        // Cancel all sibling children
        for (const sibling of this.children) {
          if (sibling !== child && !sibling.isFinished) {
            sibling.cancel();
          }
        }
        // Flag scope owner (Ch. 32.4: unflagged when scope closes)
        this.owner.flagChildFailure(this.id);
      } else {
        this.suppressedChildErrors.push(outcome.error);
        if (
          this.firstChildError instanceof ConcurrencyError &&
          outcome.error instanceof ConcurrencyError
        ) {
          this.firstChildError.addSuppressed(outcome.error);
        }
      }
    }

    if (!this.hasActiveChildren && this.allFinishedWaiter !== null) {
      const waiter = this.allFinishedWaiter;
      this.allFinishedWaiter = null;
      waiter();
    }
  }

  /**
   * `[CONC-TASK-003]`: Waits until every child task in this scope has finished.
   * Returns `true` immediately if no active children remain; otherwise blocks
   * `this.owner` (without a `cancelWakeHook` so draining cannot be bypassed).
   */
  waitAllChildren(onAllFinished: () => void): boolean {
    if (!this.hasActiveChildren) {
      return true;
    }
    this.allFinishedWaiter = onAllFinished;
    this.owner.cancelWakeHook = null;
    this.scheduler.blockTask(this.owner, `scope-drain#${this.id}`);
    return false;
  }

  /** Closes the scope after all children have finished and unflags child-failure cancellation. */
  close(): void {
    if (!this.open) return;
    this.open = false;
    this.owner.openScopes.delete(this);
    this.owner.unflagChildFailure(this.id);
    this.scheduler.recordEvent(this.owner.id, 'scope-close', `scope#${this.id}`);
  }

  didBodyRaiseFirst(): boolean {
    return this.bodyRaisedFirst;
  }

  getBodyError(): unknown {
    return this.bodyError;
  }

  getFirstChildError(): {
    readonly hasError: boolean;
    readonly error: unknown;
    readonly suppressed: readonly unknown[];
  } {
    return {
      hasError: this.hasChildError,
      error: this.firstChildError,
      suppressed: this.suppressedChildErrors,
    };
  }
}
