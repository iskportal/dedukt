# 32. Compile-Time and Symbolic Reference

```{dk-status} implemented-ts
:profile: Proof
:spec-status: Normative (Ch. 27, Ch. 28)
:impl-status: Implemented (TS Reference Toolchain)
```

Opaque invariant `Expr<T>`, `quote { e }`, `splice { m }` ({dk-diag}`E4045`, no implicit lifting), explicit `lift{x}`, kernel capture hygiene ({dk-diag}`E6003`), and `dedukt run --comptime` ({dk-diag}`E4053`).
