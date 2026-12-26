import { CancellationError } from './CancellationError.ts';
import { ChannelClosedError } from './ChannelClosedError.ts';
import type { ConcurrencyError } from './ConcurrencyError.ts';
import type { ChannelReceiveWaiter } from './ChannelReceiveWaiter.ts';
import type { ChannelSendWaiter } from './ChannelSendWaiter.ts';
import type { OptionResult } from './OptionResult.ts';
import type { Task } from './Task.ts';

/**
 * `[CONC-SYNC-003]`: Bounded (including capacity 0 rendezvous) and unbounded
 * FIFO message-passing channel with cooperative cancellation and close semantics.
 */
export class Channel<T> {
  /** Buffer capacity: `0` for rendezvous, `> 0` for bounded, `Infinity` for unbounded. */
  readonly capacity: number;

  private readonly buffer: T[] = [];
  private closed = false;
  private readonly sendWaiters: ChannelSendWaiter<T>[] = [];
  private readonly recvWaiters: ChannelReceiveWaiter<T>[] = [];

  constructor(capacity: number = Number.POSITIVE_INFINITY) {
    if (capacity < 0 || (Number.isNaN(capacity))) {
      throw new RangeError(`Channel capacity must be >= 0 or Infinity, got ${capacity}`);
    }
    this.capacity = capacity;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  get bufferedCount(): number {
    return this.buffer.length;
  }

  /**
   * Sends `value` on this channel or blocks `task` while full.
   * - Raises `CancellationError` if `task` is cancelled (`[CONC-CAN-001]`).
   * - Raises `ChannelClosedError` if channel is closed (`[CONC-SYNC-003]`).
   */
  sendOrBlock(
    task: Task<unknown>,
    value: T,
    onWake: (err: ConcurrencyError | null) => void,
  ): 'sent' | 'blocked' {
    task.checkCancelled();
    if (this.closed) {
      throw new ChannelClosedError('Cannot send on a closed Channel');
    }

    // Direct handoff to a waiting receiver (covers capacity === 0 rendezvous and empty buffer)
    while (this.recvWaiters.length > 0) {
      const receiver = this.recvWaiters.shift()!;
      receiver.task.cancelWakeHook = null;
      if (receiver.task.isCancelled) {
        receiver.onWake(
          { isSome: false, value: null },
          new CancellationError(`Task #${receiver.task.id} cancelled while receiving`),
        );
        continue;
      }
      receiver.onWake({ isSome: true, value }, null);
      return 'sent';
    }

    // Buffer space available
    if (this.buffer.length < this.capacity) {
      this.buffer.push(value);
      return 'sent';
    }

    // Channel full (or capacity === 0 with no receiver): block sender
    const waiter: ChannelSendWaiter<T> = { task, value, onWake };
    this.sendWaiters.push(waiter);
    task.cancelWakeHook = () => {
      const idx = this.sendWaiters.indexOf(waiter);
      if (idx >= 0) this.sendWaiters.splice(idx, 1);
      onWake(new CancellationError(`Task #${task.id} cancelled while sending on Channel`));
    };
    task.scheduler.blockTask(task, 'channel-send');
    return 'blocked';
  }

  /**
   * Receives the next value in FIFO order, returning `None` once closed and empty,
   * or blocks `task` until a value arrives or the channel closes.
   */
  receiveOrBlock(
    task: Task<unknown>,
    onWake: (result: OptionResult<T>, err: ConcurrencyError | null) => void,
  ): { readonly status: 'received'; readonly result: OptionResult<T> } | { readonly status: 'blocked' } {
    task.checkCancelled();

    // 1. Buffered value available
    if (this.buffer.length > 0) {
      const val = this.buffer.shift()!;
      // Promote first non-cancelled blocked sender into the freed buffer slot
      while (this.sendWaiters.length > 0) {
        const sender = this.sendWaiters.shift()!;
        sender.task.cancelWakeHook = null;
        if (sender.task.isCancelled) {
          sender.onWake(new CancellationError(`Task #${sender.task.id} cancelled while sending`));
          continue;
        }
        this.buffer.push(sender.value);
        sender.onWake(null);
        break;
      }
      return { status: 'received', result: { isSome: true, value: val } };
    }

    // 2. Direct rendezvous with a blocked sender (e.g. capacity === 0)
    while (this.sendWaiters.length > 0) {
      const sender = this.sendWaiters.shift()!;
      sender.task.cancelWakeHook = null;
      if (sender.task.isCancelled) {
        sender.onWake(new CancellationError(`Task #${sender.task.id} cancelled while sending`));
        continue;
      }
      sender.onWake(null);
      return { status: 'received', result: { isSome: true, value: sender.value } };
    }

    // 3. Channel closed and empty -> None
    if (this.closed) {
      return { status: 'received', result: { isSome: false, value: null } };
    }

    // 4. Empty open channel -> block receiver
    const waiter: ChannelReceiveWaiter<T> = { task, onWake };
    this.recvWaiters.push(waiter);
    task.cancelWakeHook = () => {
      const idx = this.recvWaiters.indexOf(waiter);
      if (idx >= 0) this.recvWaiters.splice(idx, 1);
      onWake(
        { isSome: false, value: null },
        new CancellationError(`Task #${task.id} cancelled while receiving on Channel`),
      );
    };
    task.scheduler.blockTask(task, 'channel-receive');
    return { status: 'blocked' };
  }

  /**
   * `[CONC-SYNC-003]`: Closes the channel. Wakes all blocked receivers with `None`
   * and all blocked senders with `ChannelClosedError`.
   */
  close(): void {
    if (this.closed) return;
    this.closed = true;

    const receivers = this.recvWaiters.splice(0, this.recvWaiters.length);
    for (const r of receivers) {
      r.task.cancelWakeHook = null;
      r.onWake({ isSome: false, value: null }, null);
    }

    const senders = this.sendWaiters.splice(0, this.sendWaiters.length);
    for (const s of senders) {
      s.task.cancelWakeHook = null;
      s.onWake(new ChannelClosedError('Channel closed while sender was blocked'));
    }
  }
}
