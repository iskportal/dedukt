# 31. Effects and Concurrency Reference

```{dk-status} implemented-ts
:profile: Core
:spec-status: Normative (Ch. 30, Ch. 32)
:impl-status: Implemented (TS Runtime & Checker; native AtomicI64/ChannelI64 in dedukt.hpc)
```

Effect lattice `{side, div, exn, ffi}`, `@pure` ({dk-diag}`E7001`), `effect T` polymorphism, `taskScope`, `spawn`, `Sendable`/`Sync`, `Atomic`, `Mutex`, `Channel`, and `ScopeClosedError`.
