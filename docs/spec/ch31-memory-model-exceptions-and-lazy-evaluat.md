# Chapter 31: Memory Model, Exceptions, and Lazy Evaluation

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Operational Semantics, Runtime, and Numerics
```

## Memory and Resource Lifetime

(dk-rule-run-mem-001)=
- `[RUN-MEM-001]` DeduKt guarantees automatic memory safety: programs without unsafe FFI MUST NOT exhibit use-after-free, dangling references, or buffer overflows. Whether reclamation uses tracing garbage collection, reference counting, or region/escape analysis is implementation-defined.

(dk-rule-run-mem-002)=
- `[RUN-MEM-002]` **Concurrent memory model (DRF-SC):** DeduKt adopts Data-Race-Free Sequential Consistency (DRF-SC). Immutable values and `SYNCHRONIZED` `lazy` bindings are safely shareable across tasks without additional locking. Concurrent unsynchronized accesses to the same aliased `mut` cell or mutable tensor where at least one access is a write constitute a **data race**: safe DeduKt programs MUST NOT exhibit memory corruption on a data race, but the read value is *unspecified* (synchronization MUST use `Atomic<T>`, `Mutex<T>`, or channels from the concurrency library).

(dk-rule-run-mem-003)=
- `[RUN-MEM-003]` **Synchronization primitive contract:** The APIs of `Atomic<T>`, `Mutex<T>` and `Channel<T>` and their happens-before edges are defined in Chapter `§ch:concurrency`.

## Exceptions (`try
/`catch`/`finally`)`

(dk-rule-run-exn-001)=
- `[RUN-EXN-001]` `throw e;` requires `e <: Throwable` and unwinds the call stack to the nearest dynamically enclosing `try` block with a matching `catch (id : E)` clause ($V \mathrel{<:} E$).

(dk-rule-run-exn-002)=
- `[RUN-EXN-002]` A `finally` block MUST execute on every exit path from `try`/`catch` (normal completion, `return`, `break`, `continue`, or propagating exception). If `finally` itself throws or executes `return`, that abrupt completion supersedes the pending completion.

## Lazy Evaluation and Concurrency Semantics

Every `lazy x : T := expr;` binding transitions through a strict 3-state machine: $\mathsf{Uninit} \to \mathsf{Evaluating} \to \mathsf{Value}(v)$. The machine rules are in Section `§sec:opsem-lazy`:

(dk-rule-run-lazy-001)=
- `[RUN-LAZY-001]` **Cycle trap:** If the same task reads `x` while it is computing `x`, the runtime MUST immediately throw `LazyCycleError <: Throwable`.

(dk-rule-run-lazy-002)=
- `[RUN-LAZY-002]` **Retry on exception:** If `expr` throws an exception during initialization, `x` reverts to `Uninit` so a subsequent read retries evaluation rather than caching a broken state.

(dk-rule-run-lazy-003)=
- `[RUN-LAZY-003]` **Concurrency modes (`@lazyMode`):**
- `Synchronized` (default): At most one task executes `expr`; concurrent readers block until `Value` is published with release-acquire memory ordering.
- `Publication`: Multiple tasks may race to compute `expr`, but the first completed value is published atomically and returned to all readers.
- `Unsynchronized` (surface argument `NONE`): a single-task optimization; concurrent unsynchronized access to a `Unsynchronized` lazy binding is a data race (unspecified duplicate evaluation).
