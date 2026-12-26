# Chapter 30: Effects, Purity, and Controlled Mutation

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Operational Semantics, Runtime, and Numerics
```

## Effects in Function Types
- `[EFF-POLY-001]` Effect sets may be abstracted via `effect T` parameters, allowing higher-order functions to propagate their argument's effect set without duplicating overloads (resolving O7).

(dk-rule-eff-type-001)=
- `[EFF-TYPE-001]` Every function type carries an effect set $\varepsilon\subseteq\{\mathsf{side},\mathsf{div},\mathsf{exn},\mathsf{ffi}\}$: observable side effect, possible non-termination, possible uncaught `Throwable`, foreign call. It is written with annotations before the type or on the declaration. `@pure` means $\mathsf{side},\mathsf{ffi}\notin\varepsilon$; `@total` means $\varepsilon=\emptyset$. Without an annotation a written function type has all four.

(dk-rule-eff-sub-001)=
- `[EFF-SUB-001]` $(\bar x{:}\bar A)\xrightarrow{\varepsilon_1}B_1<:(\bar x{:}\bar A')\xrightarrow{\varepsilon_2}B_2$ requires the conditions of Sub-Fun and $\varepsilon_1\subseteq\varepsilon_2$.

(dk-rule-eff-inf-001)=
- `[EFF-INF-001]` The effect of an expression is the union of the effects of its evaluation; a function value's effect is that of its body and is latent until called. A declaration or lambda checked against an annotated type MUST have $\varepsilon_{\text{body}}\subseteq\varepsilon$ (`E7001` for \textsf{side}, \textsf{ffi}; `E6002` for \textsf{div}, \textsf{exn}). A lambda without an expected type gets $\varepsilon_{\text{body}}$.

(dk-rule-eff-ovl-001)=
- `[EFF-OVL-001]` Effect sets take part in inference and overload resolution through subtyping only.

(dk-rule-eff-core-001)=
- `[EFF-CORE-001]` The built-in operators and primitive constructors have $\varepsilon=\emptyset$, except those that can raise, which have $\{\mathsf{exn}\}$.

```dedukt
@pure
twice : (f : @pure (x : Int64) -> Int64, a : Int64) -> Int64 := { f{f{a}}; };
```

There are no effect variables: a higher-order function states one fixed contract for its parameter (Chapter `§ch:open`). Obligation `O-EFF`: the subtyping order is sound for effects.

## Purity Restrictions

(dk-rule-eff-pure-001)=
- `[EFF-PURE-001]` Inside a `@pure` function, the compiler MUST reject: (a) calling any non-`@pure` function; (b) reading or writing any `mut` variable captured from an outer scope; and (c) mutating any field of a parameter passed into the function.

(dk-rule-eff-pure-002)=
- `[EFF-PURE-002]` Local `mut` variables allocated strictly inside a `@pure` function body (and never escaping via closures or return values) ARE permitted, because their mutation is observationally unobservable outside the call (ST-style local state encapsulation).

(dk-rule-eff-alias-001)=
- `[EFF-ALIAS-001]` Mutable context instances and mutable arrays share reference identity on copy; mutating `a.x <- v;` is immediately visible through any alias of `a`.
