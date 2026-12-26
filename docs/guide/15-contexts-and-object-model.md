# 15. Contexts and Object Model

```{dk-status} implemented
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS + Native dkc)
:spec: Chapter 8
```

A **context** unifies records, templates, modules, and property dictionaries. Named contexts act as constructors (`Point{3, 4}` or `Point{y := 4, x := 3}`), default to immutable value semantics, enforce two-phase dependent initialization ({dk-diag}`E3002`), and check overrides ({dk-diag}`E3012`) and diamond collisions ({dk-diag}`E3013`).
