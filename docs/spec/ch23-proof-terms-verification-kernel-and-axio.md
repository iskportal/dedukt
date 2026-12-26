# Chapter 23: Proof Terms, Verification Kernel, and Axioms

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Logic, Proofs, and Symbolic Computation
```

## Trusted Proof Kernel Architecture

(dk-rule-proof-kern-001)=
- `[PROOF-KERN-001]` Proof verification MUST be performed by a small, self-contained **trusted proof kernel** operating solely on canonical elaborated terms. Any tactic engine, automated solver, or elaborator heuristic is *untrusted*: it MUST produce an explicit canonical proof term that the kernel independently type-checks.

(dk-rule-proof-kern-002)=
- `[PROOF-KERN-002]` The kernel MUST accept a proof term `p : P` if and only if: (a) `p` type-checks against `P : Prop` under the bidirectional typing and definitional conversion rules; (b) every function unfolded or invoked inside `p` is verified `@pure` and `@total`; and (c) every inductive type referenced satisfies strict positivity (Chapter `§ch:inductive`).

(dk-rule-proof-kern-003)=
- `[PROOF-KERN-003]` **Trusted kernel calculus:** The kernel calculus DeduKt-CIC is defined by Chapter `§ch:calculus`: universes, $\Pi$-types, $\Sigma$-types, the unit type, strictly positive inductive families, conversion with proof irrelevance, and opaque quotation. Notations, mutable cells, loops, exceptions and FFI are not kernel terms.

(dk-rule-proof-kern-004)=
- `[PROOF-KERN-004]` The rules of Chapter `§ch:calculus` are the only rules the kernel applies. Other chapters that describe them are explanatory where the two differ.

## Axioms, Auditability, and Proof Erasure

(dk-rule-proof-ax-001)=
- `[PROOF-AX-001]` Unproved assumptions MUST be introduced exclusively via `axiom name : P;`. The compiler MUST maintain a transitive dependency graph of axioms for every theorem and provide a diagnostic command/API listing all axioms relied upon by any proof.

(dk-rule-proof-erase-001)=
- `[PROOF-ERASE-001]` During compilation to executable code, all values of type `P : Prop` and all `Prop`-typed parameters MUST be erased to zero-size units, guaranteeing zero runtime overhead for verified invariants.

(dk-rule-proof-scope-001)=
- `[PROOF-SCOPE-001]` **Proof scope:** This version specifies direct proof-term construction (equational chains, structural induction, pattern matching, `refl`, `rewrite`, and `absurd`). An interactive tactic scripting DSL is deferred to a future library/specification extension.
