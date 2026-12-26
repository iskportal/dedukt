# Chapter 14: Properties and Witnesses

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Type System
```

## Properties as Context Types

A *property* is an ordinary context type parameterized over a subject type (or value) that bundles required operations and, in the `Proof` profile, required mathematical laws:

```dedukt
Monoid<T> := {
    zero : T;
    combine : (a : T, b : T) -> T;
    assoc : forall (a : T, b : T, c : T),
        combine{combine{a, b}, c} = combine{a, combine{b, c}};
    leftId  : forall (a : T), combine{zero, a} = a;
    rightId : forall (a : T), combine{a, zero} = a;
};
```

Writing `T :: Monoid` in a header constraint is syntactic sugar for requiring an implicit or explicit witness parameter of type `Monoid<T>`.

## Witness Resolution, Multiple Witnesses, and Coherence

A single mathematical type frequently admits multiple valid algebraic structures (for example, `Int` is a `Monoid` under both addition with `0` and multiplication with `1`). DeduKt resolves defect `TYPE-07` by supporting **scoped, named witnesses** with strict coherence rules:

(dk-rule-prop-wit-001)=
- `[PROP-WIT-001]` Any context instance `W : P<T>` in scope (declared locally or opened via `using`) is a candidate witness for constraint `T :: P`.

(dk-rule-prop-wit-002)=
- `[PROP-WIT-002]` **Implicit resolution.** For a goal `T :: P` without an explicit witness, candidates are searched tier by tier. The tiers are: each lexical scope from innermost to outermost, where the declarations of a scope form one tier preceding the tier of its `using` imports; then the package scope; then `dedukt.core`. Scope tier precedence always overrides specificity; within a single tier the most specific applicable witness wins, ties produce an ambiguity error, and explicitly supplied witnesses bypass implicit resolution (O13.1).

(dk-rule-prop-wit-006)=
- `[PROP-WIT-006]` **Applicability.** A candidate $W:\forall\bar p.\,\bar Q\Rightarrow P'$ is applicable to goal $G$ iff there is $\sigma$ with $P'\sigma\equiv G$ and every premise $Q_i\sigma$ resolves by the same procedure. A candidate with an unresolvable premise is inapplicable; an ambiguous premise is reported as ambiguity.

(dk-rule-prop-wit-007)=
- `[PROP-WIT-007]` **Specificity.** $W_1$ is at least as specific as $W_2$ iff the conclusion of $W_1$ is an instance of the conclusion of $W_2$; it is more specific iff the converse fails.

(dk-rule-prop-wit-008)=
- `[PROP-WIT-008]` **Selection.** In the first tier with an applicable candidate, the unique most-specific one is selected. If there is none such (several maximal candidates) the result is `E4011`. Lower tiers MUST NOT be consulted once a tier has an applicable candidate, and an ambiguous premise inside a tier immediately halts resolution with `E4011` without falling back to lower tiers. No applicable candidate in any tier is `E4010`.

(dk-rule-prop-wit-003)=
- `[PROP-WIT-003]` **Explicit witness disambiguation:** Callers MAY always pass a specific witness explicitly (e.g., \texttt{fold<Int>\{xs, witness := IntMulMonoid\}}), bypassing implicit search.

(dk-rule-prop-wit-004)=
- `[PROP-WIT-004]` **Witness identity in dependent types:** Because two witnesses `W1, W2 : Ord<T>` may define different orderings, two types parameterized by witnesses (e.g., `SortedSet<T, W1>` and `SortedSet<T, W2>`) are definitionally equal if and only if `W1` $\equiv$ `W2`. A compiler MUST NOT merge structures instantiated with distinct witnesses.

(dk-rule-prop-wit-005)=
- `[PROP-WIT-005]` **Witness-resolution termination and cycle detection:** Recursive witness synthesis (e.g., synthesizing `EqDec<List<T>>` from `EqDec<T>`) MUST maintain an active goal stack $\mathcal{G}$. Every recursive subgoal $G'$ spawned while resolving $G$ MUST have strictly smaller structural type-constructor size than $G$ (Paterson condition) and MUST NOT match any ancestor goal in $\mathcal{G}$ up to $\alpha$-equivalence. Any cycle or non-decreasing subgoal MUST immediately fail with witness-cycle error `E4012`, guaranteeing termination of witness search.

Obligation `O-WIT`: the selected witness is unique and lower tiers cannot change it.

## Mathematical Laws vs.\ Computational Implementations

(dk-rule-prop-law-001)=
- `[PROP-LAW-001]` In the `Proof` profile, constructing a witness for a property containing `Prop` law fields requires supplying valid proof terms for every law.

(dk-rule-prop-law-002)=
- `[PROP-LAW-002]` In the `Core` and `Notation` profiles, `Prop` law fields in a property definition are statically erased and unchecked; however, a `Proof`-profile module importing a witness from a `Core`-only module MUST treat unverified laws as explicit unproved axioms rather than verified theorems.
