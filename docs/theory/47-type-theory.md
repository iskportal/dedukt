# 47. Type Theory

```{dk-status} normative
:profile: Proof
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS Reference; subset in Native dkc)
:spec: Chapters 9–12, 14
```

## 47.1 Bidirectional Type Checking

Pure Hindley–Milner type inference breaks down in the presence of subtyping, dependent types, overload resolution, and exact decimal literals (`0.1` as `Real` vs. `Float64`). DeduKt therefore uses **bidirectional type checking** (Specification Chapter 9), splitting typing into two mutually recursive judgments:

- **Synthesis** ($\Gamma \vdash e \Rightarrow T$): computes the principal type $T$ bottom-up from $e$.
- **Checking** ($\Gamma \vdash e \Leftarrow T$): pushes an expected type $T$ top-down into $e$.

Core bidirectional rules:

$$\frac{x : T \in \Gamma}{\Gamma \vdash x \Rightarrow T}\;\text{[T-Var]} \qquad \frac{\Gamma \vdash e \Rightarrow T \qquad \Gamma \vdash T <: U}{\Gamma \vdash e \Leftarrow U}\;\text{[T-Sub]}$$

$$\frac{\Gamma \vdash f \Rightarrow (x : A) \to B \qquad \Gamma \vdash a \Leftarrow A}{\Gamma \vdash f\{a\} \Rightarrow B[a/x]}\;\text{[T-App]} \qquad \frac{\Gamma, x : A \vdash e \Leftarrow B}{\Gamma \vdash (x) \mapsto e \Leftarrow (x : A) \to B}\;\text{[T-Lam-Check]}$$

Notice how `[T-Lam-Check]` enables unannotated lambda parameters when passed to a function with a known signature, and how pushing `Real` into a decimal literal keeps it exact ({dk-rule}`TYPE-LIT-002`).

## 47.2 Stratified Universes and Constraint Solving

To rule out Girard's / Russell's paradox ($\mathsf{Type} : \mathsf{Type}$), every type inhabits a stratified universe (Specification Chapter 10):

$$\mathsf{Prop} : \mathsf{Type}\;0 : \mathsf{Type}\;1 : \mathsf{Type}\;2 : \cdots$$

Universe levels form an algebra over $\{0, u + 1, \max(u, v)\}$ with explicit polymorphic constraints $u \le v$ and $u < v$. Given a constraint set $C$, the solver constructs a directed weighted graph where:
- $u \le v$ adds a $0$-weight edge $u \xrightarrow{0} v$,
- $u < v$ adds a $+1$-weight edge $u \xrightarrow{+1} v$.

Zero-weight strongly connected components equate universe variables ($u = v$); any positive-weight cycle is unsatisfiable and triggers {dk-diag}`E4070`. Unentailed `max` bounds emit {dk-diag}`E4071`.

## 47.3 Dependent Functions ($\Pi$) and Dependent Pairs ($\Sigma$)

When a return type depends on the value of an argument (such as `Tensor<Float64, {n,}>` or a proof `forall (a : PeanoNat), add{a, Zero{}} = a`), the function space generalizes to a **dependent product ($\Pi$-type)**:

$$\frac{\Gamma \vdash A : s_1 \qquad \Gamma, x : A \vdash B : s_2}{\Gamma \vdash \Pi (x : A).\, B : \mathsf{imax}(s_1, s_2)}\;\text{[}\Pi\text{-Form]}$$

Here $\mathsf{imax}(s_1, \mathsf{Prop}) = \mathsf{Prop}$ (impredicative quantification into `Prop`), while $\mathsf{imax}(\mathsf{Type}\;i, \mathsf{Type}\;j) = \mathsf{Type}\;\max(i, j)$. Dependent pairs ($\Sigma (x : A).\, B$) package a value $a : A$ with a dependent payload $b : B[a/x]$.

## 47.4 Subtyping, LUB, GLB, and Variance

DeduKt's subtyping relation $\Gamma \vdash S <: T$ forms a bounded lattice with top `Any` and bottom `Nothing`:

$$\Gamma \vdash \mathsf{Nothing} <: T <: \mathsf{Any}$$

- **Sealed variant subtyping:** If `sealed S := V_1 + ... + V_k;`, then $V_i <: S$ via a materialized injection $\mathsf{Inject}_{(V_i, S)}$.
- **Function variance:** Contravariant in parameters, covariant in return type, covariant in effect sets:

$$\frac{\Gamma \vdash A' <: A \qquad \Gamma \vdash B <: B' \qquad E \sqsubseteq E'}{\Gamma \vdash (A \to^E B) <: (A' \to^{E'} B')}\;\text{[Sub-Fun]}$$

- **Declared generic variance:** Parameters marked `out T` must appear only in positive (covariant) positions; `in T` only in negative (contravariant) positions; violations emit {dk-diag}`E4063`.
- **Principal generic instantiation:** Unannotated generic calls solve lower bounds to their **least upper bound (LUB)** without widening to `Any` unless `Any` is itself forced by the bounds ({dk-diag}`E4060`–{dk-diag}`E4062`).

## 47.5 Definitional Equality and Conversion

Type-level computation relies on **definitional equality** ($\Gamma \vdash t \equiv u : T$, Specification Chapter 11), generated as the congruence closure of:

- $\beta$-reduction: $(\lambda x : A.\; t)\; u \longrightarrow_\beta t[u/x]$
- $\delta$-unfolding: expanding a transparent `@total` definition to its body
- $\iota$-reduction: reducing a `when`/eliminator applied to a known constructor
- $\zeta$-reduction: substituting local `let` bindings
- Proof irrelevance: for any $P : \mathsf{Prop}$ and $p, q : P$, $\Gamma \vdash p \equiv q : P$

The **conversion rule** bridges computation and typing:

$$\frac{\Gamma \vdash t : A \qquad \Gamma \vdash A \equiv B : s}{\Gamma \vdash t : B}\;\text{[Conv]}$$
