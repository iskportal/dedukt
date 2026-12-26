# 16. Type System

```{dk-status} implemented-ts
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (Full TS Checker; Core + Sealed + Closures in Native dkc)
:spec: Chapters 9–14
```

Combines bidirectional typing ($\Gamma dash e \Rightarrow T$, $\Gamma dash e \Leftarrow T$), subtyping (`Nothing <: T <: Any`, materialized `sealed` injections, explicit `in`/`out` variance {dk-diag}`E4063`), principal LUB generic instantiation ({dk-diag}`E4060`–{dk-diag}`E4062`), stratified universes ({dk-diag}`E4070`–{dk-diag}`E4071`), scope-over-specificity witnesses ({dk-diag}`E4010`–{dk-diag}`E4012`), and exact `Real` certificates ({dk-diag}`E4040`, {dk-diag}`E6004`). See [Theory: Type Theory](../theory/47-type-theory).
