import type { SchedulerEvent } from './SchedulerEvent.ts';
import type { SchedulerOptions } from './SchedulerOptions.ts';
import type { SchedulerPolicy } from './SchedulerPolicy.ts';
import { Task } from './Task.ts';
import { TaskScope } from './TaskScope.ts';

/**
 * Deterministic cooperative scheduler (`[CONC-SCHED-001]`).
 * Uses a seeded mulberry32 PRNG for `'seeded-random'` interleavings and
 * deterministic queue ordering for `'round-robin'`, `'fifo'`, and `'lifo'`.
 */
export class Scheduler {
  readonly seed: number;
  readonly policy: SchedulerPolicy;
  readonly quantum: number;
  readonly stepLimit: number;
  private readonly recordTrace: boolean;

  private prngState: number;
  private nextTaskId = 1;
  private nextScopeId = 1;
  private totalSteps = 0;

  private readonly runQueue: Task<unknown>[] = [];
  private readonly allTasks = new Map<number, Task<unknown>>();
  private currentTask: Task<unknown> | null = null;
  private readonly trace: SchedulerEvent[] = [];

  constructor(options: SchedulerOptions = {}) {
    this.seed = (options.seed ?? 1) >>> 0;
    this.policy = options.policy ?? 'round-robin';
    this.quantum = Math.max(1, options.quantum ?? 1);
    this.stepLimit = options.stepLimit ?? 100_000;
    this.recordTrace = options.recordTrace ?? false;
    this.prngState = this.seed === 0 ? 0x9e3779b9 : this.seed;
  }

  /** Deterministic mulberry32 PRNG in `[0, 1)`. */
  nextRandom(): number {
    let t = (this.prngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  createRootTask<T = unknown>(runtimeState: unknown = null): Task<T> {
    const task = new Task<T>(this.nextTaskId++, 'root', null, this, runtimeState);
    this.allTasks.set(task.id, task as Task<unknown>);
    this.enqueue(task as Task<unknown>);
    return task;
  }

  createTask<T = unknown>(
    scope: TaskScope,
    name: string,
    runtimeState: unknown = null,
  ): Task<T> {
    const task = new Task<T>(this.nextTaskId++, name, scope, this, runtimeState);
    this.allTasks.set(task.id, task as Task<unknown>);
    this.recordEvent(task.id, 'spawn', name);
    return task;
  }

  openScope(owner: Task<unknown>): TaskScope {
    return new TaskScope(this.nextScopeId++, owner, this);
  }

  enqueue(task: Task<unknown>): void {
    if (task.isFinished) return;
    task.status = 'runnable';
    if (!this.runQueue.includes(task)) {
      this.runQueue.push(task);
    }
  }

  blockTask(task: Task<unknown>, reason: string): void {
    if (task.isFinished) return;
    task.status = 'blocked';
    const idx = this.runQueue.indexOf(task);
    if (idx >= 0) this.runQueue.splice(idx, 1);
    this.recordEvent(task.id, 'block', reason);
  }

  wakeTask(task: Task<unknown>, reason = 'ready'): void {
    if (task.isFinished) return;
    task.status = 'runnable';
    if (!this.runQueue.includes(task)) {
      this.runQueue.push(task);
    }
    this.recordEvent(task.id, 'wake', reason);
  }

  pickNextRunnable(): Task<unknown> | null {
    while (this.runQueue.length > 0) {
      let idx = 0;
      switch (this.policy) {
        case 'round-robin':
        case 'fifo':
          idx = 0;
          break;
        case 'lifo':
          idx = this.runQueue.length - 1;
          break;
        case 'seeded-random':
          idx = Math.floor(this.nextRandom() * this.runQueue.length);
          break;
      }
      const [task] = this.runQueue.splice(idx, 1);
      if (task.status === 'runnable') {
        this.recordEvent(task.id, 'pick', task.name);
        return task;
      }
    }
    return null;
  }

  hasBlockedTasks(): boolean {
    for (const task of this.allTasks.values()) {
      if (task.status === 'blocked') return true;
    }
    return false;
  }

  getCurrentTask(): Task<unknown> | null {
    return this.currentTask;
  }

  setCurrentTask(task: Task<unknown> | null): void {
    this.currentTask = task;
  }

  incrementSteps(): number {
    this.totalSteps += 1;
    return this.totalSteps;
  }

  getSteps(): number {
    return this.totalSteps;
  }

  getTrace(): readonly SchedulerEvent[] {
    return this.trace;
  }

  recordEvent(taskId: number, kind: SchedulerEvent['kind'], detail?: string): void {
    if (!this.recordTrace) return;
    this.trace.push({
      step: this.totalSteps,
      taskId,
      kind,
      ...(detail !== undefined ? { detail } : {}),
    });
  }
}
