# 24. Expression Reference

```{dk-status} implemented
:profile: Core
:spec-status: Normative (Ch. 15–19)
:impl-status: Implemented (TS + Native dkc)
```

Calls `f{a, b}`, named args `Point{x := 3, y := 4}`, UFCS `x.f{y}`, tuples `Tuple{1, 2}` / `Tuple<Int64>{,}`, `exprBlock`s, `if`/`else`, `when`, `while`, lambdas `() -> T := { ... }`, `quote`/`splice`/`lift`, and `op?`/`op??`.
