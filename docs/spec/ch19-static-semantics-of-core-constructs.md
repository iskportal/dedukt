# Chapter 19: Static Semantics of Core Constructs

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Expressions, Functions, and Control Flow
```

These rules complete those of Chapter `§ch:type-system`. $\Gamma\vdash e\Rightarrow T$ synthesizes and $\Gamma\vdash e\Leftarrow T$ checks. $\Gamma$ also records mutability, written $\mathsf{mut}\;x:T$.

## Declarations and Statements

$$
\frac{\Gamma\vdash e\Leftarrow T}{\Gamma\vdash (x:T:=e)\dashv\Gamma,x:T}
\qquad
\frac{\Gamma\vdash e\Rightarrow T}{\Gamma\vdash (x:=e)\dashv\Gamma,x:T}
$$

$$
\frac{\mathsf{mut}\;x:T\in\Gamma\quad\Gamma\vdash e\Leftarrow T}{\Gamma\vdash x \leftarrow e : \mathtt{Unit}}
\qquad
\frac{\Gamma\vdash e\Leftarrow R}{\Gamma;R\vdash \mathtt{return}\;e:\mathtt{Nothing}}
\qquad
\frac{\Gamma\vdash e\Rightarrow E\quad E<:\mathtt{Throwable}}{\Gamma\vdash\mathtt{throw}\;e:\mathtt{Nothing}}
$$

$$
\frac{\Gamma\vdash e\Leftarrow T}{\Gamma\vdash(\mathtt{mut}\;x:T:=e)\dashv\Gamma,\mathsf{mut}\,x:T}
\qquad
\frac{\Gamma\vdash e\Leftarrow T}{\Gamma\vdash(\mathtt{lazy}\;x:T:=e)\dashv\Gamma,x:T}
\qquad
\frac{\Gamma\vdash e\Rightarrow T}{\Gamma\vdash e;\dashv\Gamma}
$$

$$
\frac{L\ \text{labels an enclosing loop, or is omitted inside a loop}}{\Gamma\vdash\mathtt{break}@L,\ \mathtt{continue}@L:\mathtt{Nothing}}
$$

Here $R$ is the return type of the enclosing function. A recursive definition MUST carry a type annotation (`E4001`).

## Blocks, Contexts, and Projection

$$
\frac{\Gamma_0=\Gamma\quad\Gamma_{i-1}\vdash s_i\dashv\Gamma_i\quad\Gamma_{n}\vdash e\Rightarrow T}{\Gamma\vdash\{s_1;\dots;s_n;e;\}\Rightarrow T}
$$

$$
\frac{\Gamma_{i-1}\vdash (x_i:T_i:=e_i)\dashv\Gamma_i}{\Gamma\vdash\{x_1:T_1:=e_1;\dots\}\Rightarrow\{x_1:T_1;\dots\}}
\qquad
\frac{\Gamma\vdash c\Rightarrow C\quad (m:T)\in\mathrm{public}(C)}{\Gamma\vdash c.m\Rightarrow T[c/\mathrm{self}]}
$$

$$
\frac{C\ \text{has abstract members}\ x_i:T_i\quad\Gamma\vdash a_i\Leftarrow T_i[a_1/x_1,\dots,a_{i-1}/x_{i-1}]}{\Gamma\vdash C\{a_1,\dots,a_n\}\Rightarrow C}
$$

## Lists, Indexing, and Control Flow

$$
\frac{\Gamma\vdash e_i\Leftarrow T}{\Gamma\vdash\{e_1,\dots,e_n\}\Leftarrow\mathtt{List<}T\mathtt{>}}
\qquad
\frac{\Gamma\vdash e_i\Rightarrow T_i\quad T=\mathrm{LUB}(T_i)}{\Gamma\vdash\{e_1,\dots,e_n\}\Rightarrow\mathtt{List<}T\mathtt{>}}
$$

$$
\frac{\Gamma\vdash c\Leftarrow\mathtt{Bool}\quad\Gamma\vdash b\Leftarrow\mathtt{Unit}}{\Gamma\vdash\mathtt{while}\,(c)\,b:\mathtt{Unit}}
\qquad
\frac{\Gamma\vdash s\Rightarrow S\quad p_i:S\dashv\Delta_i\quad\Gamma,\Delta_i\vdash g_i\Leftarrow\mathtt{Bool}\quad\Gamma,\Delta_i\vdash b_i\Leftarrow T}{\Gamma\vdash\mathtt{when}\,(s)\{p_i\ \mathtt{if}\ g_i\to b_i\}\Leftarrow T}
$$

$$
\frac{\Gamma\vdash b\Leftarrow T\quad E_i<:\mathtt{Throwable}\quad\Gamma,x_i:E_i\vdash h_i\Leftarrow T\quad\Gamma\vdash f\Leftarrow\mathtt{Unit}}{\Gamma\vdash\mathtt{try}\;b\;\mathtt{catch}\,(x_i:E_i)\,h_i\;\mathtt{finally}\;f\Leftarrow T}
$$

(dk-rule-type-when-001)=
- `[TYPE-WHEN-001]` Guarded branches do not count towards exhaustiveness.

(dk-rule-type-for-001)=
- `[TYPE-FOR-001]` `for (x in e)` requires \texttt{e.iterator\{\}} of a type with `hasNext : () -> Bool` and `next : () -> T`; then `x : T`.

(dk-rule-type-lit-001)=
- `[TYPE-LIT-001]` An integer literal takes an expected numeric type if its value is representable, else `E1004`; without one it is `Int64`. A float literal defaults to `Float64`. No implicit numeric conversion applies to non-literals.

(dk-rule-type-lit-002)=
- `[TYPE-LIT-002]` A decimal floating literal without a float suffix, checked against `Real` or `Rational`, denotes the exact rational number written; it is never rounded through `Float64`.

## Built-in Operators

In `Core`, operators form a fixed table, from tightest to loosest. Both operands of a numeric operator have the same type.

| Operators | Associativity | Typing |
| --- | --- | --- |
| unary `-`, `!` | prefix | numeric; `Bool` |
| `*` `/` `%` | left | $(N,N)\to N$ |
| `+` `-` | left | $(N,N)\to N$ |
| `<` `<=` `>` `>=` | none | $(N,N)\to\mathtt{Bool}$, $N$ ordered |
| `==` `!=` | none | `EqDec<`$T$`>` |
| `&&` | left | `Bool` |
| `\|\|` | left | `Bool` |
