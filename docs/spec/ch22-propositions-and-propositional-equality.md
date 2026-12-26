# Chapter 22: Propositions and Propositional Equality

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Logic, Proofs, and Symbolic Computation
```

## The `Prop
 Universe and Logical Connectives`

Under the `Proof` profile, logical statements are types in universe `Prop` (Chapter `§ch:universes`). Standard connectives are defined inductively in `dedukt.proof`:
- **Truth and Falsity:** `True : Prop` (with single constructor `trivial : True`) and `False : Prop` (zero constructors; supports ex falso quodlibet `absurd<A> : False -> A`).
- **Conjunction, Disjunction, Negation:** `And<P, Q> : Prop`, `Or<P, Q> : Prop`, `Not<P> : Prop := P -> False`.
- **Quantification:** `forall (x : A), P` (dependent function into `Prop`) and `exists (x : A), P` (inductive witness pair in `Prop`).

## Propositional Equality (`=
) vs.\ Computational Equality (`==`)`

(dk-rule-proof-eq-001)=
- `[PROOF-EQ-001]` The privileged operator `a = b` denotes **propositional equality** (\texttt{Eq<T>\{a, b\} : Prop}), an inductive family with a single constructor `refl<T, x : T> : x = x`.

(dk-rule-proof-eq-002)=
- `[PROOF-EQ-002]` Computational Boolean equality `a == b : Bool` is an ordinary decidable comparison operator resolved via an `EqDec<T>` witness. It is strictly distinct from `a = b : Prop`.

(dk-rule-proof-eq-003)=
- `[PROOF-EQ-003]` **Decidability gate:** A computational `if` or `when` expression MUST NOT branch directly on a proposition `P : Prop` (such as `x = y`) unless a witness of type `Decidable<P>` (\texttt{IsTrue\{p : P\} + IsFalse\{np : Not<P>\}}) is in scope and explicitly matched.

### Normative Core Proof Signatures

Every `Proof`-profile implementation MUST provide the following core propositional primitives in `dedukt.proof` (used throughout Appendix `§app:examples`):

```dedukt
// Propositional equality (subsingleton inductive in Prop)
Eq<T : Type<u>> : (a : T, b : T) -> Prop;
refl<T : Type<u>, x : T> : Eq<T>{x, x};

// Equality elimination (J / Leibniz substitution) & derived lemmas
subst<T : Type<u>, P : T -> Type<v>, a : T, b : T> :
    (h : a = b, pa : P{a}) -> P{b};
cong<A : Type<u>, B : Type<v>, a : A, b : A> :
    (f : A -> B, h : a = b) -> f{a} = f{b};
sym<T : Type<u>, a : T, b : T> : (h : a = b) -> b = a;
trans<T : Type<u>, a : T, b : T, c : T> : (h1 : a = b, h2 : b = c) -> a = c;

// Empty proposition & decidability wrapper in Type<0>
False : Prop;
absurd<A : Type<u>> : (f : False) -> A;
IsTrue<P : Prop>  := { proof : P; };
IsFalse<P : Prop> := { refutation : P -> False; };
sealed Decidable<P : Prop> := IsTrue<P> + IsFalse<P>;
```

(dk-rule-proof-eq-004)=
- `[PROOF-EQ-004]` Because `Eq` is a subsingleton inductive in `Prop`, `subst` is permitted to eliminate into any computational universe `Type<v>` (`[TYPE-ELIM-002]`) and computes definitionally on `refl`: \texttt{subst\{refl, pa\}} $\equiv$ `pa`.
