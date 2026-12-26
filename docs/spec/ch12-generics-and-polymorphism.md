# Chapter 12: Generics and Polymorphism

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Type System
```

## Type and Value Parameters

Generic headers `<...>` accept both type parameters (constrained by `: Type`, `:: Prop`, `<: Bound`, or `:> Bound`) and value parameters (e.g., `n : Nat`).

```dedukt
Matrix<T :: Ring, rows : Nat, cols : Nat> := {
    data : Tensor<T, {rows, cols}>;
};
```

## Generic Instantiation

Consider a call of $f:\langle \bar p:\bar K\rangle(x_1{:}A_1,\dots,x_n{:}A_n)\xrightarrow{\varepsilon}B$ with expected type $E_{\text{opt}}$. Each $p_i$ is a type or value parameter; $\theta$ maps parameters to solutions, and $?p$ marks an unsolved one.

(dk-rule-gen-inst-001)=
- `[GEN-INST-001]` **Order.** The elaborator MUST proceed as follows.
- Bind every explicit type or value argument in $\theta$.
- For each supplied argument $a_i$ in textual order: if $A_i\theta$ is closed, check $a_i\Leftarrow A_i\theta$; otherwise synthesize $a_i\Rightarrow S_i$ and record $S_i<:A_i\theta$. In a dependent signature, a later $A_i$ is read with earlier arguments substituted, so value parameters are also solved from type indices. An argument that cannot synthesize (an unannotated function body or \texttt{\{,\}}), or whose dependent expected type references an earlier postponed value argument, is postponed until step 4.
- Only for parameters still unsolved, record $B\theta<:E_{\text{opt}}$. An expected type never overrides a solution obtained from steps 1–2.
- Solve all constraints; then check postponed arguments.
- Require a unique instantiation, then resolve property constraints `::` by witness search.

(dk-rule-gen-inst-002)=
- `[GEN-INST-002]` **Solving.** An equality constraint (from an invariant position or a value index) is solved by first-order unification up to definitional equality. For a type parameter bounded only by subtyping, with lower bounds $L$ (including declared `:>`) and upper bounds $U$ (including declared `<:`), the solution is the *principal* one: $\mathrm{LUB}(L)$ if $L\ne\emptyset$, else $\mathrm{GLB}(U)$; it MUST satisfy every constraint. $\mathrm{LUB}(L)=`Any`$ is not a valid solution unless `Any` occurs in $L$, and $\mathrm{GLB}(U)=`Nothing`$ is not valid unless `Nothing` occurs in $U$.

(dk-rule-eff-poly-001)=
- `[GEN-INST-002a]` Effect variables introduced by `effect T` (`[EFF-POLY-001]`) solve to the union (join) of their lower-bound effect sets in $\mathcal{P}(\{\mathsf{side},\mathsf{div},\mathsf{exn},\mathsf{ffi}\})$.

(dk-rule-gen-inst-003)=
- `[GEN-INST-003]` **Higher-kinded parameters.** $?F\,\bar a$ is solved only when $\bar a$ are distinct bound variables (a pattern problem) or the other side has a matching named head with the same arity. Other cases are unsolved constraints.

(dk-rule-gen-inst-004)=
- `[GEN-INST-004]` **Diagnostics.** A parameter with no determining constraint is `E4060`; inconsistent constraints are `E4061`; several incomparable solutions are `E4062`. The elaborator MUST NOT choose among them.

(dk-rule-gen-inst-005)=
- `[GEN-INST-005]` In overload resolution each candidate is instantiated separately. $E_{\text{opt}}$ may complete an instantiation of a candidate but MUST NOT remove an ambiguity or affect most-specific ranking (`[OVL-RES-007]`).

Obligation `O-GEN`: soundness of solving and uniqueness of the principal solution.

## Variance

(dk-rule-type-var-001)=
- `[TYPE-VAR-001]` Generic type parameters are **invariant** by default.

(dk-rule-type-var-002)=
- `[TYPE-VAR-002]` A parameter marked `out T` is **covariant**: if $A<:B$ then $F\langle A\rangle<:F\langle B\rangle$. Its computed polarity MUST be $0$ or $+$.

(dk-rule-type-var-003)=
- `[TYPE-VAR-003]` A parameter marked `in T` is **contravariant**: if $A<:B$ then $F\langle B\rangle<:F\langle A\rangle$. Its computed polarity MUST be $0$ or $-$. A violated annotation is `E4063`.

(dk-rule-type-var-004)=
- `[TYPE-VAR-004]` Use-site variance projections (`List<out Number>`, `Array<in Int64>`) are permitted in `typeArg` and restrict member calls accordingly.

Polarities are $\{0,+,-,\pm\}$, ordered $0\sqsubset\{+,-\}\sqsubset\pm$ with join $\sqcup$. Negation $\neg$ swaps $+$ and $-$. Composition $q\circ p$ is $0$ if either is $0$, else $p$ if $q=+$, $\neg p$ if $q=-$, and $\pm$ if $q=\pm$.

(dk-rule-type-var-005)=
- `[TYPE-VAR-005]` **Polarity analysis.** $\pi_\alpha(T)$ is defined recursively:

\small

| $T$ | $\pi_\alpha(T)$ |
| --- | --- |
| $\alpha$; another variable or constant | $+$; $0$ |
| $(x{:}A)\to B$ | $\neg\pi_\alpha(A)\sqcup\pi_\alpha(B)$ |
| $A\,.\,B$, $A+B$, immutable field | join of the components |
| `mut` field of type $A$ | $\pm\circ\pi_\alpha(A)$ |
| $G\langle T_1,\dots,T_n\rangle$ | $\bigsqcup_i \mathrm{var}_G(i)\circ\pi_\alpha(T_i)$ |
| value argument or index mentioning $\alpha$; proposition argument | $\pm$ |
| `effect` parameter (in $\alpha$ vs.\ itself) | $0$ for type vars; $+$ in covariant function-effect position |
| $F\langle\bar T\rangle$ with $F$ a parameter | ($+$ if $F=\alpha$) $\sqcup\ \bigsqcup_i \pm\circ\pi_\alpha(T_i)$ |

(dk-rule-type-var-006)=
- `[TYPE-VAR-006]` For recursive and mutually recursive declarations, $\mathrm{var}_G$ is the least fixed point of this analysis, starting from $0$.

Obligation `O-VAR`: if $\pi_\alpha(T)$ is at most $+$ (resp.\ $-$) then $T$ is monotone (resp.\ antitone) in $\alpha$.

## Higher-Kinded Polymorphism

(dk-rule-type-hkt-001)=
- `[TYPE-HKT-001]` In DeduKt 1.0, higher-kinded type parameters are supported naturally through dependent universe-typed parameters: a type constructor parameter is simply a parameter of function kind `F : Type -> Type`. No separate kind syntax is required.
