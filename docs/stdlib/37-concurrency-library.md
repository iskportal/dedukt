# 37. Concurrency (`dedukt.sync`)

```{dk-status} implemented
:profile: Core
:spec-status: System Concurrency Library (v0.9.6)
:impl-status: Implemented (POSIX Pthreads & C11 Atomics in `runtime/c/dedukt_rt.h`)
```

## `dedukt.sync` (`stdlib/dedukt/sync.dk`)
- **OS Thread Tasks:** `taskSpawn(fn)`, `taskAwait(taskId)`.
- **Mutex & Read-Write Lock:** `mutexNew`, `mutexLock`, `mutexUnlockSet`, `mutexAdd`, `mutexFree`; `rwlockNew`, `rwlockRead`, `rwlockWrite`, `rwlockFree`.
- **Condition Variable, Barrier & Semaphore:** `condNew`, `condSignal`, `condBroadcast`, `condWaitFlag`, `condFree`; `barrierNew`, `barrierWait`, `barrierFree`; `semNew`, `semWait`, `semTryWait`, `semPost`, `semFree`.
- **Cancellation Tokens, Atomics & Channels:** `cancelNew`, `cancelTrigger`, `cancelIsCancelled`, `cancelFree`; `hpcAtomic*`; `hpcChan*`.
