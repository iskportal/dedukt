# 10. Effect Polymorphism and Structured Concurrency

```{dk-status} implemented-ts
:profile: Core
:spec: Chapters 30, 32
Effect checking (`E7001`, `E7002`), `effect T` polymorphism, and structured concurrency (`taskScope`, `spawn`, `Sendable`/`Sync`, `Atomic`, `Mutex`, `Channel`) are implemented in the TypeScript reference toolchain; lock-free native `AtomicI64` and `ChannelI64` are also implemented in `dedukt.hpc`.
```

## The Effect Lattice (`{side, div, exn, ffi}`)

DeduKt tracks computational effects directly on function types using a finite four-element lattice (Specification Chapter 30):

- `side` — Observable I/O, filesystem access, or shared state mutation.
- `div` — Potential non-termination (unbounded loops or general recursion).
- `exn` — Raising runtime exceptions (`throw`).
- `ffi` — Foreign function calls (`@extern` / device buffer calls).

A `@pure` function has the empty effect set `{}`. Calling a side-effecting or foreign function from a `@pure` context is rejected statically with {dk-diag}`E7001`:

```dedukt
@pure
twice : (f : @pure (x : Int64) -> Int64, a : Int64) -> Int64 := {
  f{f{a}};
};
```

Annotating a non-function type with an effect set emits {dk-diag}`E7002`.

### Effect Polymorphism with `effect T`

Higher-order library functions like `map` should be `@pure` when given a `@pure` callback and effectful when given an effectful callback. DeduKt supports **effect polymorphism** via `effect E` parameters: the caller's effect set is computed as the lattice union (join) of the instantiated effect arguments.

## Structured Concurrency

Unstructured background threads leak resources and cause silent data races. DeduKt enforces **structured concurrency** (Specification Chapter 32):

- Every spawned task `spawn<T> : (work : () -> T) -> Task<T>` belongs to an enclosing `taskScope`.
- A `taskScope` never exits until all child tasks have completed or been cancelled; attempting to spawn into a closed scope raises `ScopeClosedError`.
- **Static Capture Safety:** Closures passed to `spawn` are checked against two distinct marker capabilities:
  - `Sendable` — safe to transfer ownership across task boundaries.
  - `Sync` — safe to share concurrently across tasks (such as `Atomic`, `Mutex`, and `Channel`).
- The TypeScript runtime includes a deterministic scheduler for reproducible concurrency testing, while the native C11 runtime provides `<stdatomic.h>` `AtomicI64` and `pthread`-backed bounded `ChannelI64` via `dedukt.hpc`.

## What's Next

[Chapter 11: Native Compilation, SIMD, OpenMP, and GPU Kernels](11-native-hpc-and-gpu) shows how DeduKt compiles numerical and parallel workloads directly to native C11, OpenMP, SIMD, CUDA, and GLSL.
