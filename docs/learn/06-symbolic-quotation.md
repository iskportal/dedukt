# 6. Symbolic Computation with `Expr<T>`

```{dk-status} implemented-ts
:profile: Proof
:spec: Chapters 24, 27
Typed `Expr<T>`, `quote`, `splice`, and explicit `lift` are implemented and tested in the TypeScript reference toolchain (`npm run dedukt`).
```

In computer algebra systems like Mathematica, symbolic expressions are dynamically typed trees: you only discover that you differentiated a string or added a matrix to a boolean at runtime. In DeduKt, symbolic expressions carry their **static result type** in `Expr<T>` (Specification Chapter 27).

## Opaque, Invariant `Expr<T>`

An `Expr<T>` represents a well-typed canonical expression whose evaluation produces a value of type `T`:

```dedukt
{
  q : Expr<Int64> := quote { 1 + 2 };
}
```

Key typing rules of `Expr<T>`:

- **`Expr<T>` is distinct from `T`:** `Expr<Int64>` is neither a subtype nor a supertype of `Int64`. You cannot accidentally pass an unevaluated symbolic expression where a number is expected, or vice versa.
- **`Expr<T>` is invariant in `T`:** Even if `Circle <: Shape`, `Expr<Circle>` is **not** a subtype of `Expr<Shape>`.
- **Bidirectional propagation into `quote`:** Writing `q : Expr<Real> := quote { 0.1 };` propagates `Real` into the quotation so `0.1` stays an exact rational ({dk-rule}`TYPE-LIT-002`). Type errors inside `quote { 1 + true }` are caught immediately at compile time ({dk-diag}`E4002`).

## Composing Expressions with `splice`

To assemble larger symbolic expressions from smaller `Expr<T>` fragments, use `splice { m }` inside a `quote`:

```dedukt
wrap : (x : Expr<Nat>) -> Expr<Nat> := {
  quote { Succ{ splice { x } } };
};
```

Two strict safety boundaries apply:

1. **No `splice` outside `quote` ({dk-diag}`E4045`):** Splicing at runtime outside a quotation (or nesting more `splice`s than enclosing `quote`s) is rejected statically.
2. **No implicit lifting ({dk-diag}`E4002`):** Inside `splice { m }`, `m` **must** have type `Expr<A>`. Passing a plain runtime value `x : Int64` directly to `splice { x }` is rejected; use explicit `lift{x} : Expr<Int64>` to embed a computed runtime value into syntax. This guarantees you always know which subexpressions are evaluated now vs. quoted for later.

## Nested Quotations and Kernel Hygiene

Quotations nest cleanly (`quote { quote { 42 } }` has type `Expr<Expr<Int64>>`), and double splices `splice { splice { mm } }` step cleanly through two quote levels.

Inside kernel-verified proofs (`Proof` profile), capturing an inadmissible runtime variable across a quotation boundary is rejected with {dk-diag}`E6003` ({dk-rule}`KERN-QUOTE-002`), preserving soundness of the proof kernel.

## What's Next

Now that you have seen both DeduKt's general-purpose core and its symbolic expression model, **Part III** introduces the proof assistant dimension: [Chapter 7: Propositions, Equality, and the `DeduKt-CIC` Kernel](07-propositions-and-proofs).
