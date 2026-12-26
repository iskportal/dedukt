# 20. Runtime and Operational Semantics

```{dk-status} implemented
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS Abstract Machine + Native C11 Runtime)
:spec: Chapters 29–33
```

CEK continuation-stack semantics, `{side, div, exn, ffi}` effect enforcement ({dk-diag}`E7001`, {dk-diag}`E7002`), structured concurrency (`taskScope`, `spawn`, `Sendable`/`Sync`, `Atomic`, `Mutex`, `Channel`), and deterministic parallel numerical reductions ({dk-rule}`NUM-PAR-001`). See [Theory: Operational Semantics](../theory/49-operational-semantics).
