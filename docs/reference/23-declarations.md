# 23. Declaration Reference

```{dk-status} partial
:profile: Core
:spec-status: Normative (Ch. 5)
:impl-status: val/mut/fn/context/sealed/using/notation/theorem/axiom Implemented; enum/lazy/local-block pending in TS CoreLowerer
```

| Construct | Syntax | Status |
| :--- | :--- | :--- |
| Binding | `x : T := e;` / `mut x : T := e;` | Implemented (TS + Native) |
| Multi-name | `x, y : T := e;` | Implemented (TS) |
| Function | `f : (x : A) -> B := { ... };` | Implemented (TS + Native) |
| Context | `C := { x : Int; };` | Implemented (TS + Native) |
| Sealed sum | `sealed S := A + B;` | Implemented (TS + Native) |
| Notation | `notation<a : Term, b : Term> f{a, b} = a op b;` | Implemented (TS) |
| Proof | `theorem t : (a == b) := refl;` / `axiom a : T;` | Implemented (Native `--proof` + TS Kernel) |
| `enum`, `lazy`, `local { ... }` | `enum Color := Red + Blue;` | Specified (Unimplemented in TS `CoreLowerer`) |
