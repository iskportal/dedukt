# 25. Type Reference

```{dk-status} implemented
:profile: Core
:spec-status: Normative (Ch. 9–14)
:impl-status: Implemented (TS; Core + Sealed + List + Closures in Native dkc)
```

Top/bottom (`Any`, `Nothing`, `Unit`), primitives (`Bool`, `Char`, `String`, `Nat`, `Int`, `Int8`–`UInt64`, `Float32`, `Float64`, `Rational`, `Real`), compound (`Tuple`, `List`, `Tensor`, functions, contexts, `sealed`), proof/symbolic (`Prop`, `Type u`, `Level`, `Eq`, `False`, `Acc`, `Expr<T>`, `NonZero`, `SeparationWitness`, `PositivityWitness`), concurrency (`TaskScope`, `Task`, `Atomic`, `Mutex`, `Channel`, `Sendable`, `Sync`).
