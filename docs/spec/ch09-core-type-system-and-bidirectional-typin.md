# Chapter 9: Core Type System and Bidirectional Typing

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Type System
```

DeduKt employs a static, sound, bidirectional type system combining structural/nominal subtyping, parametric polymorphism, dependent types (in the `Proof` profile), and property witnesses.

## Bidirectional Typing Judgments

Type checking is formalized via two mutually recursive judgments over a typing context $\Gamma$ (mapping variables, types, and witnesses to their kinds/types):
- **Synthesis (inference):** $\Gamma \vdash e \Rightarrow T$ reads "under $\Gamma$, expression $e$ synthesizes type $T$."
- **Checking:** $\Gamma \vdash e \Leftarrow T$ reads "under $\Gamma$, expression $e$ checks against expected type $T$."

The core structural rules are:

$$
\frac{x : T \in \Gamma}{\Gamma \vdash x \Rightarrow T}\;\textsc{(T-Var)}
  \qquad
  \frac{\Gamma \vdash e \Rightarrow S \quad \Gamma \vdash S \mathrel{<:} T}{\Gamma \vdash e \Leftarrow T}\;\textsc{(T-Sub)}
$$

$$
\frac{\Gamma, x : A \vdash b \Leftarrow B}{\Gamma \vdash (x : A) \to B \coloneqq b \Rightarrow (x : A) \to B}\;\textsc{(T-Abs)}
  \qquad
  \frac{\Gamma \vdash f \Rightarrow (x : A) \to B \quad \Gamma \vdash a \Leftarrow A}{\Gamma \vdash f\{a\} \Rightarrow B[a/x]}\;\textsc{(T-App)}
$$

$$
\frac{\Gamma \vdash c \Leftarrow \texttt{Bool} \quad \Gamma \vdash e_1 \Leftarrow T \quad \Gamma \vdash e_2 \Leftarrow T}{\Gamma \vdash \texttt{if } (c)\; e_1\; \texttt{else}\; e_2 \Leftarrow T}\;\textsc{(T-If-Chk)}
$$

$$
\frac{\Gamma \vdash c \Leftarrow \texttt{Bool} \quad \Gamma \vdash e_1 \Rightarrow T_1 \quad \Gamma \vdash e_2 \Rightarrow T_2}{\Gamma \vdash \texttt{if } (c)\; e_1\; \texttt{else}\; e_2 \Rightarrow \mathrm{LUB}(T_1, T_2)}\;\textsc{(T-If-Syn)}
$$

(dk-rule-type-bidir-001)=
- `[TYPE-BIDIR-001]` Whenever an expected type $T$ is known from context (such as a declaration annotation `x : T := e;`, a function parameter type, or a `return` target), the type checker MUST operate in checking mode ($\Leftarrow T$).

(dk-rule-type-bidir-002)=
- `[TYPE-BIDIR-002]` Unannotated empty list literals \texttt{\{,\}} and overloaded numeric literals require checking mode (or a type argument); if an empty list literal appears in synthesis mode with no expected type, compilation MUST reject it as an under-constrained type (`E4001`).

(dk-rule-type-bidir-003)=
- `[TYPE-BIDIR-003]` When a synthesized type is not a subtype of the expected type and no coercion of this specification applies, the program is rejected with `E4002`.

## Subtyping, LUB, and GLB

Subtyping $\Gamma \vdash S \mathrel{<:} T$ is a reflexive, transitive preorder bounded above by `Any` (top type) and below by `Nothing` (bottom type):

$$
\Gamma \vdash \texttt{Nothing} \mathrel{<:} T \mathrel{<:} \texttt{Any}
$$

Function types are contravariant in parameter types and covariant in return types:

$$
\frac{\Gamma \vdash A_2 \mathrel{<:} A_1 \quad \Gamma, x : A_2 \vdash B_1 \mathrel{<:} B_2}{\Gamma \vdash (x : A_1) \to B_1 \mathrel{<:} (x : A_2) \to B_2}\;\textsc{(Sub-Fun)}
$$

Sub-Fun additionally requires $\varepsilon_1\subseteq\varepsilon_2$ for the effect sets of the two function types (`[EFF-SUB-001]`).

(dk-rule-type-lub-001)=
- `[TYPE-LUB-001]` The Least Upper Bound $\mathrm{LUB}(T_1, T_2)$ of two types is defined as follows:
- If $T_1 \mathrel{<:} T_2$, then $\mathrm{LUB}(T_1, T_2) = T_2$; if $T_2 \mathrel{<:} T_1$, then $\mathrm{LUB}(T_1, T_2) = T_1$.
- If $T_1$ and $T_2$ are structural context types, $\mathrm{LUB}(T_1, T_2)$ is the structural context type containing the intersection of their public member names, where each shared immutable member $m$ has type $\mathrm{LUB}(T_1.m, T_2.m)$ (and shared `mut` members are retained only if their types are definitionally equal).
- If $T_1$ and $T_2$ are distinct variants of a common `sealed` sum type $U$, then $\mathrm{LUB}(T_1, T_2) = U$.
- Otherwise, $\mathrm{LUB}(T_1, T_2) = `Any`$.

(dk-rule-type-lub-002)=
- `[TYPE-LUB-002]` The Greatest Lower Bound $\mathrm{GLB}(T_1, T_2)$ is the dual intersection type: for structural contexts, the union of their public member names where shared immutable fields have type $\mathrm{GLB}(T_1.m, T_2.m)$ and shared `mut` fields require $T_1.m \equiv T_2.m$ (otherwise `Nothing`); for disjoint nominal `sealed` types, `Nothing`.

(dk-rule-type-lub-003)=
- `[TYPE-LUB-003]` **Soundness of structural `LUB`/`GLB`:** By width subtyping, dropping non-shared fields and retaining every shared immutable field $m$ at $\mathrm{LUB}(T_1.m, T_2.m)$ guarantees $T_1 \mathrel{<:} L$ and $T_2 \mathrel{<:} L$. For any other structural upper bound $U$ ($T_1 \mathrel{<:} U$ and $T_2 \mathrel{<:} U$), every field $m$ of $U$ must appear in both $T_1$ and $T_2$ with $T_1.m \mathrel{<:} U.m$ and $T_2.m \mathrel{<:} U.m$ (and $T_1.m \equiv U.m \equiv T_2.m$ if `mut`), whence $\mathrm{LUB}(T_1.m, T_2.m) \mathrel{<:} U.m$ and therefore $L \mathrel{<:} U$. Thus $L$ is a genuine least upper bound (and dually for $\mathrm{GLB}$).
