# Chapter 28: Compile-Time Evaluation

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Logic, Proofs, and Symbolic Computation
```

(dk-rule-ctfe-001)=
- `[CTFE-001]` Any `@total` `@pure` expression whose free variables are compile-time constants MAY be evaluated at compile time (and MUST be evaluated when required by dependent type conversion, Chapter `§ch:def-eq`).

(dk-rule-ctfe-002)=
- `[CTFE-002]` Compile-time evaluation MUST be strictly deterministic and platform-independent: it MUST NOT access clocks, random number generators, filesystem I/O, environment variables, or raw memory addresses.
