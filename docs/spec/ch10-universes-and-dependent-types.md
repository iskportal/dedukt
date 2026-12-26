# Chapter 10: Universes and Dependent Types

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Type System
```

## Stratified Universe Hierarchy

To prevent Russell's / Girard's paradox (`Type : Type`) while supporting both proof erasure and dependent types, DeduKt stratifies types into a cumulative hierarchy of universes:

$$
\texttt{Prop} : \texttt{Type<0>} : \texttt{Type<1>} : \texttt{Type<2>} : \cdots : \texttt{Type<u>} : \texttt{Type<u + 1>}
$$

(dk-rule-type-univ-001)=
- `[TYPE-UNIV-001]` `Prop` is the impredicative universe of logical propositions. Computational data types (such as `Int64`, `Real`, `List<T>`, `Point`) live in `Type<0>` (abbreviated `Type`).

(dk-rule-type-univ-002)=
- `[TYPE-UNIV-002]` **Universe cumulativity:** For any $u \le v$, $`Type<u>` \mathrel{<:} `Type<v>`$. However, `Prop` is *not* a subtype of `Type<0>` for computational elimination (proofs cannot leak into runtime data except through `Decidable` witnesses or subsingleton elimination).

(dk-rule-type-univ-003)=
- `[TYPE-UNIV-003]` Polymorphic definitions quantify over universe level variables, subject to level constraints solved statically (Section `§sec:univ-infer`).

## Universe Inference and Generalization

Levels are $\ell::=0\mid u\mid\ell+1\mid\max(\ell,\ell)$. A constraint has the form $\ell\le\ell'$.

(dk-rule-univ-inf-001)=
- `[UNIV-INF-001]` **Implicit levels.** An omitted level (`Type`, or a universe inferred for a binder) is a fresh level variable. Exception: in a position with no variable to generalize, `Type` abbreviates `Type<0>` (`[TYPE-UNIV-001]`).

(dk-rule-univ-inf-002)=
- `[UNIV-INF-002]` **Explicit variables and constraints** are declared as generic parameters: `<u : Level, u <= v>` and `<u : Level, u < v>` declare $u\le v$ and $u<v$ (i.e.\ $u+1\le v$), matching O13.2.

(dk-rule-univ-inf-003)=
- `[UNIV-INF-003]` **Solving.** The constraints of a declaration (from its annotations, Conv, the sort rules and the declarations it uses) are normalised to $a+k\le b$ with $b$ a variable or constant, splitting $\max$ on the left. A positive-weight cycle (e.g.\ $u+1\le u$) makes the set unsatisfiable (`E4070`); a zero-weight cycle (e.g.\ $u\le v, v\le u$) is satisfiable and equates the participating variables ($u=v$). A constraint with $\max$ on the right that is not already entailed is `E4071`; the elaborator MUST NOT pick a disjunct.

(dk-rule-univ-inf-004)=
- `[UNIV-INF-004]` **Generalization.** Level variables occurring in the signature become universe parameters of the declaration, together with the constraints among them. Other variables take their least solution. A variable with no determined solution and no place in the signature is `E4071`. Each use of a generalized declaration instantiates fresh levels and adds its constraints.

(dk-rule-univ-inf-005)=
- `[UNIV-INF-005]` The kernel receives explicit levels and constraints and re-checks admissibility (`[KERN-UNIV-001]`); it performs no inference.

Obligation `O-UNIV`: the solver is computable, sound and complete for normalised constraints.

## Dependent Function ($\Pi$) and Dependent Pair ($\Sigma$) Types

(dk-rule-type-dep-001)=
- `[TYPE-DEP-001]` A dependent function type `(x : A) -> B` (where $x$ may occur free in $B$) classifies functions whose return type depends on the argument value. Non-dependent `A -> B` is syntactic sugar for `(_ : A) -> B`.

(dk-rule-type-dep-002)=
- `[TYPE-DEP-002]` A dependent pair (context) type \texttt{\{ x : A; y : B\{x\}; \}} generalizes $\Sigma_{x : A} B(x)$: the type of a subsequent field may refer to earlier immutable fields of the same context.

(dk-rule-type-dep-003)=
- `[TYPE-DEP-003]` Value-indexed types (such as `Vec<T, n : Nat>` or \texttt{Tensor<Float64, \{m, n\}>}) are ordinary generic types with value parameters.

## Proof Irrelevance

(dk-rule-type-irr-001)=
- `[TYPE-IRR-001]` For any proposition $P : `Prop`$ and any two proof terms $p_1, p_2 : P$, the type checker treats $p_1$ and $p_2$ as definitionally equal ($p_1 \equiv p_2$). Consequently, all proof terms of type $P : `Prop`$ carry zero runtime information and MUST be erasable during code generation without affecting observable execution.

(dk-rule-type-elim-001)=
- `[TYPE-ELIM-001]` **Elimination from `Prop`:** Eliminating an inductive proposition $P : `Prop`$ into another proposition $Q : `Prop`$ is always permitted. Eliminating $P : `Prop`$ into a computational type $T : `Type<u>`$ is FORBIDDEN in general (e.g., one cannot extract a runtime `Nat` from \texttt{exists (n : Nat), P\{n\}}).

(dk-rule-type-elim-002)=
- `[TYPE-ELIM-002]` **Subsingleton elimination exception:** Eliminating $P : `Prop`$ into $T : `Type<u>`$ is permitted if and only if $P$ is a *subsingleton inductive*: either (a) $P$ has zero constructors (such as `False`, enabling `absurd<T> : False -> T`), or (b) $P$ has exactly one constructor each of whose non-parameter arguments lives in `Prop` or occurs as one of the result indices (`[KERN-ELIM-002]`; such as `Eq` and `And<A, B>` when $A, B : `Prop`$). For all other propositions, runtime branching requires an explicit `Decidable<P> : Type<0>` witness.
