# Chapter 32: Structured Concurrency

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Operational Semantics, Runtime, and Numerics
```

## Tasks and Scopes

```dedukt
taskScope<T> : (body : (s : TaskScope) -> T) -> T;
// member of TaskScope
spawn<T> : (work : () -> T) -> Task<T>;  // O5, O13.3
// members of Task<T>
await : () -> T;
cancel : () -> Unit;
// in dedukt.core
checkCancelled : () -> Unit;
```

(dk-rule-conc-task-001)=
- `[CONC-TASK-001]` The unit of concurrency is the task. A script runs in a root task. Tasks MAY run in parallel.

(dk-rule-conc-task-002)=
- `[CONC-TASK-002]` Every other task belongs to exactly one scope. `spawn` on a scope that has exited raises `ScopeClosedError` at runtime.

(dk-rule-conc-safe-001)=
- `[CONC-SAFE-001]` Concurrency safety distinguishes `Sendable` (safe value transfer across tasks) from `Sync` (safe concurrent sharing). Closures passed to `spawn` MUST capture only immutable (`Sendable`) or synchronized (`Sync`, such as `Atomic`, `Mutex`, `Channel`) bindings (resolving O10, O13.3).

(dk-rule-conc-task-003)=
- `[CONC-TASK-003]` `taskScope` does not return, normally or abruptly, until every child has finished (completed, raised or cancelled).

(dk-rule-conc-exn-001)=
- `[CONC-EXN-001]` If the body raises, the children are cancelled, awaited, and the body's exception propagates.

(dk-rule-conc-exn-002)=
- `[CONC-EXN-002]` If a child raises anything but `CancellationError`, the scope cancels the other children and the body, waits for all, and raises the first recorded child exception; later ones are attached to it as suppressed.

(dk-rule-conc-exn-003)=
- `[CONC-EXN-003]` `await` yields the child's value or re-raises its exception.

(dk-rule-conc-can-001)=
- `[CONC-CAN-001]` Cancellation is cooperative. A cancelled task observes it at `await`, `send`, `receive`, lock acquisition and `checkCancelled`, which raise `CancellationError <: Throwable`. `finally` blocks run. Catching the error does not clear the cancelled state.

(dk-rule-conc-can-002)=
- `[CONC-CAN-002]` Cancelling a task cancels the tasks of the scopes it has open.

(dk-rule-conc-sched-001)=
- `[CONC-SCHED-001]` Scheduling and thread pools are implementation-defined; an implementation SHOULD eventually run every runnable task. Deadlock is possible and need not be detected.

## Synchronization

```dedukt
// members of Atomic<T>
load : () -> T;
store : (value : T) -> Unit;
compareAndSet : (expected : T, value : T) -> Bool;
// Mutex<T>
withLock<R> : (f : (guarded : T) -> R) -> R;
// Channel<T>, bounded
channel<T> : (capacity : Nat) -> Channel<T>;
send : (value : T) -> Unit;
receive : () -> Option<T>;
close : () -> Unit;
```

(dk-rule-conc-sync-001)=
- `[CONC-SYNC-001]` `Atomic` operations are indivisible and sequentially consistent.

(dk-rule-conc-sync-002)=
- `[CONC-SYNC-002]` `withLock` holds the lock while `f` runs and releases it on every exit. The lock is not reentrant; reacquiring it in the same task raises `LockError`.

(dk-rule-conc-sync-003)=
- `[CONC-SYNC-003]` `send` blocks while the channel is full (with capacity 0, until a receiver takes the value) and raises `ChannelClosedError` after `close`. `receive` yields values in order, and `None` once the channel is closed and empty.

(dk-rule-conc-share-001)=
- `[CONC-SHARE-001]` Immutable values MAY be shared freely. Shared mutable state requires synchronization (`[RUN-MEM-002]`). Static race safety for `spawn` closures is enforced via `Sendable` and `Sync` (`[CONC-SAFE-001]`); runtime `ScopeClosedError` guards scope escape, and deadlocks are not statically rejected.

## Happens-Before

(dk-rule-conc-hb-001)=
- `[CONC-HB-001]` Happens-before is the transitive closure of program order within a task and these edges: `spawn` to the child's start; a child's end to a successful `await` and to the exit of its scope; unlock to the next lock; an atomic write to a read that observes it; a send to the matching receive; `close` to a receive that observes it; publication of a lazy value to its reads.

(dk-rule-conc-hb-002)=
- `[CONC-HB-002]` Two accesses conflict if they touch the same location and one writes. A program with no execution containing conflicting accesses unordered by happens-before has only sequentially consistent behaviour (DRF-SC).

## Transitions

A configuration is $\langle T;S;\sigma\rangle$: $T$ maps task identifiers to task states (each with a scope and a cancellation flag), $S$ maps scopes to their children and an open flag. A step chooses one task that is not blocked. The library operations step as follows.

| Redex in task $t$ | Step |
| --- | --- |
| \texttt{taskScope\{f\}} | add an open scope $n$; push frame $\mathsf{Scope}(n)$; call `f` with $\mathsf{Scope}(n)$ |
| \texttt{s.spawn\{f\}} | if $s$ is open, add task $t'$ calling `f` to it and yield $\mathsf{Task}(t')$; else raise `ScopeClosedError` |
| completion at $\mathsf{Scope}(n)$ | if the completion is $\mathsf{raise}$, flag all children; block until all have finished; close $n$; continue with the first recorded child exception if the body did not itself raise first, else with the body's completion |
| child ends with $\mathsf{raise}(x)$, $x$ not `CancellationError` | record $x$ in its scope; flag its siblings and the scope's owner |
| \texttt{t'.await\{\}} | blocked until $t'$ finishes; then yield its value or raise its exception |
| \texttt{t'.cancel\{\}} | flag $t'$ and the tasks of its open scopes; yield `Unit` |
| cancellation point, $t$ flagged | raise `CancellationError` |
| `load`, `store`, `compareAndSet` | one indivisible step on $\sigma$ |
| \texttt{m.withLock\{f\}} | if free, take it, push $\mathsf{Unlock}(m)$, call `f`; if held by $t$, raise `LockError`; else blocked |
| completion at $\mathsf{Unlock}(m)$ | release $m$; propagate |
| `send`, `receive`, `close` | as in `[CONC-SYNC-003]`; a step is blocked while its condition does not hold |

A scope owner flagged only because a child failed is unflagged when its scope closes.

Obligations: `O-CONC-SCOPE` (a finished task has no unfinished child) and `O-CONC-DRF`.
