# 11. Source Files and Compilation Units

```{dk-status} implemented
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS + Native dkc)
:spec: Chapters 3, 4
```

DeduKt `.dk` files are **literate by default** ({dk-rule}`SRC-IGN-001`):
- Only top-level contexts starting at column 1 (`{ ... }` or `Name := { ... }`) are parsed as program text.
- Text outside column-1 contexts is ignored by the compiler (and rendered as prose by `dedukt render`).
- Code-like ignored lines emit warning {dk-diag}`W1001` ({dk-rule}`SRC-WARN-001`).
- Top-level unnamed `{ ... }` contexts execute sequentially as a script without requiring `main`.
