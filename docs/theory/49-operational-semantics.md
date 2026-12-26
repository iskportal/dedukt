# 49. Operational Semantics

```{dk-status} normative
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS Abstract Machine + Native C11 Runtime)
:spec: Chapters 29–32
```

## 49.1 Abstract Machine Configurations

DeduKt specifies its deterministic operational semantics via a **continuation-stack abstract machine** (CEK-style, Specification Chapter 29). A machine configuration is a triple:

$$\langle c \mid \rho \mid K \rangle$$

where:
- $c$ is the active control item (an expression $e$, a statement $s$, a value $v$, or an abrupt completion $\mathsf{ret}(v)$ / $\mathsf{exn}(v)$),
- $\rho$ is the lexical environment mapping variable identifiers to immutable values or mutable store locations $\ell$,
- $K$ is the continuation stack of pending evaluation frames $F_1 :: F_2 :: \cdots :: \mathsf{halt}$.

## 49.2 Strict Left-to-Right Small-Step Transitions

DeduKt is **strict (call-by-value)** with deterministic left-to-right argument evaluation:

$$\langle f\{a_1, a_2\} \mid \rho \mid K \rangle \longrightarrow \langle f \mid \rho \mid \square\{a_1, a_2\} :: K \rangle$$

$$\langle \mathsf{clos}(\lambda x.\, e, \rho_0) \mid \rho \mid \square\{v\} :: K \rangle \longrightarrow \langle e \mid \rho_0[x \mapsto v] \mid K \rangle$$

Abrupt completions (`return v` or `throw e`) unwind the continuation stack $K$ frame by frame until caught by the nearest enclosing function boundary (`return`) or `try`/`catch`/`finally` handler (`throw`), running every `finally` block along the way.

## 49.3 Big-Step Evaluation Perspective

For pure terminating expressions, small-step reduction induces the standard big-step judgment $\rho \vdash e \Downarrow v$:

$$\frac{\rho \vdash e_1 \Downarrow \mathsf{true} \qquad \rho \vdash e_2 \Downarrow v}{\rho \vdash \mathsf{if}\,(e_1)\,\{e_2\}\;\mathsf{else}\;\{e_3\} \Downarrow v} \qquad \frac{\rho \vdash s \Downarrow C_i\{v_1, \dots, v_k\} \qquad \rho[x_j \mapsto v_j] \vdash b_i \Downarrow v}{\rho \vdash \mathsf{when}\,(s)\,\{\dots; C_i\{x_1, \dots, x_k\} \to b_i; \dots\} \Downarrow v}$$

## 49.4 Lazy Cells and Memoized Forcing

Specified `lazy` bindings suspend an expression in a thunk cell $\mathsf{Thunk}(e, \rho)$. The first force evaluates $e$ under $\rho$, memoizes the resulting value in-place, and transitions the cell to $\mathsf{Forced}(v)$. Under concurrent access, cell initialization synchronizes via happens-before edges so the thunk executes at most once without data races (Specification Chapter 31).

## 49.5 Effect Lattice and Purity Soundness

Effects form the finite powerset lattice $\mathcal{E} = \mathcal{P}(\{\mathsf{side}, \mathsf{div}, \mathsf{exn}, \mathsf{ffi}\})$ ordered by subset inclusion $\sqsubseteq$ with join $\sqcup = \cup$ and bottom $\bot = \emptyset$ (`@pure`):

- Any expression typed with effect $\bot$ is guaranteed to perform zero store writes to external locations, zero I/O, zero FFI calls, and zero uncaught exceptions.
- `@total` strengthens `@pure` by also requiring $\mathsf{div} \notin E$ via structural or `@decreasing` well-founded termination.

## 49.6 Concurrency Semantics and DRF-SC

In Specification Chapter 32, a multi-task configuration extends the sequential machine with a task pool $\mathcal{T}$ and a scope tree $\mathcal{S}$:
- Every task $t \in \mathcal{T}$ is owned by a live `taskScope` $S \in \mathcal{S}$; `S` cannot complete until all child tasks reach a terminal state (proved as a model invariant in `lean/DeduKt/Concurrency.lean`).
- Synchronization primitives (`spawn`, `join`, `Atomic` acquire/release, `Mutex` lock/unlock, `Channel` send/recv) establish a partial **happens-before** order $\prec_{\mathsf{hb}}$.
- Programs free of unsynchronized conflicting accesses enjoy **Data-Race-Freedom implies Sequential Consistency (DRF-SC)**.
