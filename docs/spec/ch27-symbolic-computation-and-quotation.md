# Chapter 27: Symbolic Computation and Quotation

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Logic, Proofs, and Symbolic Computation
```

## Built-in `Expr<T>
 vs.\ User-Defined Symbolic Domains`

DeduKt supports two complementary styles of symbolic computation:
- **Built-in canonical AST (`Expr<T>`):** Constructed via \texttt{quote \{ e \}}, representing a typed, hygienically bound canonical DeduKt expression of type `T`.
- **User-defined symbolic algebras:** Ordinary `sealed` inductive types (e.g., `Poly<T>`, `SymReal`, `TensorExpr`) tailored to domain-specific differentiation, tensor contraction, or computer algebra.

(dk-rule-sym-quot-001)=
- `[SYM-QUOT-001]` \texttt{quote \{ e \}} MUST type-check `e` in the enclosing environment and produce a value of type `Expr<T>` without evaluating `e`. Identifiers are bound by canonical symbol identity, never by raw name. In `Core`, enclosing locals may be referred to directly; in kernel terms `[KERN-QUOTE-002]` applies.

(dk-rule-sym-splice-001)=
- `[SYM-SPLICE-001]` \textbf{Splicing (\texttt{splice \{ m \}}):} Inside a \texttt{quote \{ ... \}} expression, \texttt{splice \{ m \}} requires `m : Expr<T>` in the enclosing stage, evaluates `m` to an `ExprVal(node)`, and substitutes `node` into the quoted AST with type `T` preserving binder hygiene. Using `splice` outside a `quote` is a compile-time error (`E4045`).

(dk-rule-sym-rewr-001)=
- `[SYM-REWR-001]` Symbolic rewrite rules operate explicitly via functions or proven equality theorems (\texttt{rewrite\{expr, law\}}); the compiler MUST NOT silently apply algebraic identities (such as $x - x \to 0$ or $a + b \to b + a$) to floating-point or user-defined expressions unless explicitly invoked.
