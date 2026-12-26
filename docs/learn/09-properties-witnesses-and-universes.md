# 9. Properties, Witnesses, and Universe Polymorphism

```{dk-status} implemented-ts
:profile: Core
:spec: Chapters 10, 14
Witness tier resolution (`E4010–E4012`) and universe constraint solving (`E4070–E4071`) are implemented in the TypeScript reference toolchain (`npm run dedukt`).
```

## Properties as Context Types

Mathematical abstractions—such as `Monoid<T>`, `Ring<T>`, or `EqDec<T>`—are simply **context types** whose members hold both computational operations and `Prop` laws (Specification Chapter 14). A value of such a context type is called a **witness**.

Because witnesses are ordinary context values:
- You can pass a witness **explicitly** whenever you want a non-standard structure (for example, integers ordered in reverse, or modular arithmetic under a specific modulus).
- When omitted, the compiler searches for a witness deterministically using **scope-over-specificity tiers**.

## Deterministic Witness Resolution Tiers

Witness search checks four tiers in strict priority order:

1. **Local bindings** (parameters and inner block bindings)
2. **Enclosing context members**
3. **Explicit `using` imports**
4. **Companion / type scope** of the target type

Two strict rules prevent silent spooky-action-at-a-distance:

- **Scope tier beats specificity:** A matching witness in an inner tier always wins over a more specific witness in an outer tier.
- **Ties halt immediately ({dk-diag}`E4011`):** If two witnesses tie within the winning tier, the compiler immediately halts with {dk-diag}`E4011` rather than falling through to a lower tier. Missing witnesses emit {dk-diag}`E4010`, and cyclic witness derivations emit {dk-diag}`E4012`.

## Stratified Universes and Level Constraints

To prevent Russell's paradox (`Type : Type`), DeduKt stratifies types into a cumulative hierarchy of universes (Specification Chapter 10):

$$\mathsf{Prop} : \mathsf{Type}\;0 : \mathsf{Type}\;1 : \mathsf{Type}\;2 : \dots$$

Generic definitions can be **universe-polymorphic** using explicit level parameters and inequality constraints in generic headers:

```dedukt
// Universe-polymorphic header syntax
// <u : Level, v : Level, u <= v>
// <u : Level, v : Level, u < v>
```

The universe constraint solver builds a difference-constraint graph:
- Zero-weight cycles (`u <= v` and `v <= u`) equate `u` and `v`.
- Positive-weight cycles (`u < v` and `v <= u`) are rejected with {dk-diag}`E4070`.
- Unresolved `max` constraints emit {dk-diag}`E4071`.

## What's Next

That completes DeduKt's formal reasoning foundation. **Part IV** brings everything into production systems and high-performance computing, starting with [Chapter 10: Effect Polymorphism and Structured Concurrency](10-effects-and-concurrency).
