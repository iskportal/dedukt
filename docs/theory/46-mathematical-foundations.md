# 46. Mathematical Foundations

```{dk-status} normative
:profile: Proof
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (Type Theory & Kernel)
:spec: Chapters 1, 9–14, 22–24
```

## 46.1 Sets, Types, and Algebraic Structures

Classical set theory (ZFC) treats membership $x \in S$ as an untyped proposition evaluated *after* objects are formed. Type theory—and DeduKt—takes the opposite foundational stance: **every term is born with a type** ($t : T$), and typing is a static, mechanically checkable judgment rather than an arbitrary set-theoretic predicate.

In DeduKt, fundamental mathematical constructions map directly to first-class type formers:

| Mathematical Construction | Notation | DeduKt Type Former |
| :--- | :--- | :--- |
| Cartesian product | $A \times B$ | `Tuple<A, B>` or Context `{ a : A; b : B; }` |
| Disjoint union (coproduct) | $A + B$ | `sealed S := A + B;` |
| Function space (exponential) | $A \to B$ | `(x : A) -> B` |
| Dependent product (indexed family) | $\prod_{x : A} B(x)$ | `(x : A) -> B{x}` |
| Dependent sum (subset / witness pair) | $\sum_{x : A} B(x)$ | Dependent context / $\Sigma$-type |
| Relation / predicate on $A$ | $P \subseteq A$ | `(x : A) -> Prop` |
| Algebraic structure (Group, Ring, Vector Space) | $(S, +, \cdot, \text{laws})$ | Property context type + witness |

## 46.2 Constructive Logic and the BHK Interpretation

DeduKt's logical core follows the **Brouwer–Heyting–Kolmogorov (BHK)** constructive interpretation of logical connectives:

- A proof of $P \land Q$ is a pair $\langle p, q \rangle$ where $p : P$ and $q : Q$.
- A proof of $P \lor Q$ is either $\mathsf{inl}(p)$ with $p : P$ or $\mathsf{inr}(q)$ with $q : Q$.
- A proof of $P \to Q$ is a total function transforming any proof $p : P$ into a proof $f(p) : Q$.
- A proof of $\neg P$ is a function $P \to \mathsf{False}$ (where $\mathsf{False}$ has no constructors).
- A proof of $\forall x : A.\; P(x)$ is a dependent function mapping each $a : A$ to a proof of $P(a)$.
- A proof of $\exists x : A.\; P(x)$ is a dependent pair $\langle a, p \rangle$ witnessing $a : A$ together with $p : P(a)$.

Because every proof is a constructive object, **proof checking reduces to type checking** in the trusted kernel (`DeduKt-CIC`).

## 46.3 Formal Systems, Judgments, and Inference Rules

Throughout the Theory and Specification sections, formal semantics are expressed via **judgments** and **inference rules** of the form:

$$\frac{J_1 \qquad J_2 \qquad \cdots \qquad J_n}{J}\;\text{[RULE-NAME]}$$

meaning: *whenever premises $J_1, \dots, J_n$ are derivable, conclusion $J$ is derivable*. DeduKt relies on six primary judgment forms:

1. **Well-formed context:** $\vdash \Gamma\;\mathsf{ctx}$
2. **Type synthesis (inference):** $\Gamma \vdash e \Rightarrow T$ ("in context $\Gamma$, expression $e$ synthesizes type $T$")
3. **Type checking:** $\Gamma \vdash e \Leftarrow T$ ("in context $\Gamma$, expression $e$ checks against expected type $T$")
4. **Definitional equality:** $\Gamma \vdash t \equiv u : T$
5. **Subtyping:** $\Gamma \vdash S <: T$
6. **Operational transition:** $\langle e \mid \rho \mid K \rangle \longrightarrow \langle e' \mid \rho' \mid K' \rangle$

## 46.4 Exact, Approximate, and Symbolic Computation

A defining mathematical commitment of DeduKt is refusing to conflate three distinct computational regimes:

1. **Exact computation** (`Int`, `Nat`, `Rational`, `Real` with certificates): obeys algebraic identities without rounding error.
2. **Approximate numerical computation** (`Float32`, `Float64`, `Tensor`): executes on IEEE 754 hardware with explicit precision boundaries ({dk-diag}`E4040`) and deterministic parallel reduction ({dk-rule}`NUM-PAR-001`).
3. **Symbolic computation** (`Expr<T>`, `quote`/`splice`/`lift`): manipulates typed syntactic representations explicitly rather than silently mixing syntax and values.
