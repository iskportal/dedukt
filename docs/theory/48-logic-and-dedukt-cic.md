# 48. Logic and the Calculus of Inductive Constructions (`DeduKt-CIC`)

```{dk-status} normative
:profile: Proof
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS Kernel + Native proof_kernel.dk + Lean 4 Model)
:spec: Chapters 22–26, Appendix D
```

## 48.1 The Curry–Howard Correspondence in DeduKt

Under the Curry–Howard correspondence:
- **Propositions** are types inhabiting `Prop`.
- **Proofs** are well-typed, terminating terms inhabiting those propositions.
- **Logical verification** is type checking in an isolated, small **Trusted Computing Base (TCB)**: the `DeduKt-CIC` kernel.

Everything outside the kernel—surface syntax, Pass-2 notation elaboration, type inference heuristics, C11/GPU code generation—is **untrusted** for logical soundness. Before a proof is accepted under `--proof`, the elaborator translates it into core kernel terms and hands them to `DeduKt-CIC`.

## 48.2 Kernel Syntax (`DeduKt-CIC`)

The kernel calculus (Specification Chapter 24) consists of a minimal core grammar:

$$t, u, A, B ::= x \mid c \mid s \mid \Pi(x : A).\,B \mid \lambda(x : A).\,t \mid t\;u \mid \mathsf{let}\;x : A := u\;\mathsf{in}\;t \mid \Sigma(x : A).\,B \mid \langle t, u \rangle \mid \pi_1(t) \mid \pi_2(t) \mid \mathsf{Ind} \mid \mathsf{Con} \mid \mathsf{Elim} \mid \mathsf{Quote}(t)$$

where sorts are $s ::= \mathsf{Prop} \mid \mathsf{Type}\;\ell$. Notably, the kernel **excludes** mutable cells (`mut`), `while` loops, `throw`/`try`, `@extern` FFI calls, and `Float64` hardware floats ({dk-diag}`E6003`).

## 48.3 Inductive Families and Strict Positivity

An inductive family $I$ with constructors $C_1, \dots, C_m$ is admissible in `DeduKt-CIC` only if every constructor argument satisfies **strict positivity** (Specification Chapter 25):

- $I$ must never appear to the left of an arrow in the domain of a constructor argument (ruling out $C : (I \to \mathsf{False}) \to I$, which would encode Curry's paradox and inhabit `False`).
- Nested occurrences $G(I)$ require that $G$ itself is strictly positive in its parameter and that the instantiated universe admissibility check (`[KERN-NEST-001]`) holds.
- Violations are rejected unconditionally with {dk-diag}`E6001`.

### Large Elimination Restriction

Because `Prop` is proof-irrelevant, eliminating a `Prop` inductive into a `Type u` motive is restricted to **subsingletons** (propositions with at most one constructor whose arguments are all in `Prop`, such as `Eq` and `False`, `[TYPE-ELIM-002]`). Eliminating a general `Prop` disjunction `Or` into `Bool` would violate proof irrelevance and break proof erasure.

## 48.4 Metatheoretic Properties & Lean 4 Verification

The `lean/DeduKt/` formalization (Lean 4.24.0, zero Mathlib, zero custom `axiom`s) establishes core metatheory for `DeduKt-CIC`:

1. **Weakening (`Kernel.weakening`):** Adding a fresh well-formed binding to $\Gamma$ preserves typing. *(Proved, 0 `sorry`.)*
2. **Substitution (`Kernel.substitution`):** Substituting a well-typed term preserves typing:
   $$\frac{\Gamma, x : A, \Delta \vdash t : B \qquad \Gamma \vdash u : A}{\Gamma, \Delta[u/x] \vdash t[u/x] : B[u/x]}$$
   *(Proved, 0 `sorry`.)*
3. **Subject Reduction (`Kernel.eq_preserves_typing`):** Definitional equality preserves typing. *(Proved, 0 `sorry`.)*
4. **Relative Consistency (`KernelConsistency.consistency_of_nonempty_model`):** Assuming `Nonempty Model`, there is no closed proof of $\mathsf{False}$:
   $$\neg\,\exists t.\; \emptyset \vdash t : \mathsf{False}$$
   *(Proved conditionally, 0 `sorry`; unconditional normalization-based consistency remains an explicit open research obligation in `Kernel.lean`.)*

## 48.5 Proof Erasure Adequacy

Because `Prop` terms cannot affect computational branching except through subsingleton elimination, erasing all `Prop` arguments, `theorem` declarations, and `axiom` declarations before execution preserves the exact observable behavior of every computational term (`[COMP-002]`).
