# 13. Declarations and Bindings

```{dk-status} partial
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (val/mut/fn/context/sealed/using/notation); local blocks, enum, lazy pending in TS CoreLowerer
:spec: Chapter 5
```

- **Bindings:** Immutable `x : T := e;`, mutable `mut x : T := e;` (reassigned via `<-`), multi-name `x, y : T := e;` ({dk-diag}`E4050`, {dk-diag}`E4051`).
- **Scope & Visibility:** Lexical scoping with shadowing, duplicate detection ({dk-diag}`E3001`), and `local` visibility ({dk-diag}`E3003`).
- **Annotations:** `@pure`, `@total`, `@decreasing{...}`, `@eff{...}`, `@extern`, `@export`, `@kernel`.
