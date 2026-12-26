# 26. Operator Reference

```{dk-status} implemented
:profile: Core
:spec-status: Normative (Ch. 19.4, Ch. 20)
:impl-status: Implemented (TS + Native dkc)
```

Core built-in precedence (tightest → loosest): unary `-`/`!` → `*`/`/`/`%` → `+`/`-` → `<`/`<=`/`>`/`>=` (non-assoc, {dk-diag}`E5006`) → `==`/`!=` (non-assoc) → `&&` → `||`. Reserved tokens: `:=`, `<-`, `=` ({dk-diag}`E5003`/`E0001`). See [Appendix B](../appendices/b-operators).
