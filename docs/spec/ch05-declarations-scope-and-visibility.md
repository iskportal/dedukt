# Chapter 5: Declarations, Scope, and Visibility

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Programs, Declarations, and Modules
```

## Declaration Kinds

Every declaration introduces one or more bindings into its immediately enclosing scope:
- **Value/constant definition:** `x : T := expr;` (immutable).
- **Mutable variable definition:** `mut x : T := expr;` (rebindable via `<-`).
- **Lazy definition:** `lazy x : T := expr;` (single-binding deferred evaluation; grouped \texttt{lazy \{ ... \}} blocks are forbidden).
- **Function definition:** \texttt{f : (x : A) -> B := \{ ... \};} (a value definition whose type is a function type; its RHS brace is an `exprBlock`).
- **Context/type definition:** \texttt{Point := \{ x : Real; y : Real; \};} or `sealed Expr := ...;`.
- **Abstract declaration:** `x : T;` (valid inside context templates, type signatures, and property definitions).
- **Axiom declaration:** `axiom LEM : forall (P : Prop), P + Not<P>;`.
- **Notation declaration:** `notation target = surface;` (Chapter `§ch:notation-model`). Here `=` separates the two patterns; it is not propositional equality, and `[CORE-EQ-001]` does not apply to this position.

## Multi-Name Bindings

(dk-rule-decl-multi-000)=
- `[DECL-MULTI-000]` Product values are constructed with \texttt{Tuple\{a, b, c\}}, where \texttt{Tuple<T>\{,\}} denotes the product object/empty form (resolving O1).

(dk-rule-decl-multi-001)=
- `[DECL-MULTI-001]` In `x1, \dots, xn : T := e;` with $n\ge 2$, the annotation `T` is the declared type of *each* component, and `e` MUST synthesize a product type $T_1 . \cdots . T_n$ of arity exactly $n$ with $T_i <: T$. Without an annotation each `xi` gets $T_i$. A non-product or wrong arity is `E4050`; a component type mismatch is `E4051`.

(dk-rule-decl-multi-002)=
- `[DECL-MULTI-002]` `e` is evaluated exactly once. The result is stored in a fresh temporary $t$ and then $x_i$ is bound to $\pi_i t$ in order of $i$. Side effects and exceptions of `e` occur once; if `e` raises, no `xi` is bound. With `lazy`, the $x_i$ share one lazy cell for $t$; with `mut`, each $x_i$ gets its own cell.

$$
\frac{\Gamma\vdash e\Rightarrow T_1\times\cdots\times T_n\qquad\forall i.\;\Gamma\vdash T_i<:T}{\Gamma\vdash(x_1,\dots,x_n:T:=e)\dashv\Gamma,x_1{:}T,\dots,x_n{:}T}
$$

The expression syntax that constructs a product value is not yet specified (Chapter `§ch:open`); a product value can currently only be received, for example from an `@extern` or library function returning one.

## Lexical Scope, Shadowing, and Forward References

(dk-rule-decl-scope-001)=
- `[DECL-SCOPE-001]` DeduKt is strictly lexically scoped. Inner blocks (`exprBlock`, nested `contextLiteral`, function parameter lists, `for`/`when` binders) MAY shadow names from outer scopes, except that redeclaring the exact same name with an identical parameter signature in the same scope is a duplicate-declaration error (`E3001`).

(dk-rule-decl-scope-002)=
- `[DECL-SCOPE-002]` Within a `contextLiteral` or file top level, type names and function signatures MAY be mutually recursive (forward-referenced across declarations in the same context). Value initializers, however, execute strictly top-to-bottom; reading a non-`lazy` value binding before its initializer has completed is a static definite-initialization error (`E3002`).

(dk-rule-decl-scope-003)=
- `[DECL-SCOPE-003]` Within an `exprBlock`, bindings are strictly sequential: a binding is in scope only for subsequent statements in that block.

(dk-rule-decl-shadow-001)=
- `[DECL-SHADOW-001]` **Shadowing built-in `dedukt.core` names:** A user package MAY declare a local or public type/function with the same unqualified name as an implicitly imported `dedukt.core` symbol (e.g., a pedagogical Peano `Nat`); the package declaration shadows the implicit import within that package, while the built-in symbol remains accessible via its fully qualified name `dedukt.core.Nat`. Standard code SHOULD prefer distinct names (such as `PeanoNat`) to avoid reader confusion.

## Visibility: `local
 and Flattened Visibility Blocks`

All declarations in a context or file are *public* by default unless marked `local`.

(dk-rule-decl-vis-001)=
- `[DECL-VIS-001]` A declaration marked `local` is accessible only within the immediately enclosing context (and its nested blocks/contexts). It is excluded from the context's public type signature and cannot be accessed via `.name` from outside.

(dk-rule-decl-vis-002)=
- `[DECL-VIS-002]` A flattened visibility block \texttt{local \{ item1; item2; \};} MUST be semantically equivalent to prefixing every direct item inside it with `local` in the enclosing context. It does *not* create a nested sub-context or introduce an extra namespace level.

(dk-rule-decl-vis-003)=
- `[DECL-VIS-003]` A `local` block is a statement-only construct; it is syntactically invalid in expression position.

(dk-rule-decl-vis-004)=
- `[DECL-VIS-004]` **Public signature leakage prohibition:** A public declaration's type signature (parameter types, return type, generic bounds, or exposed property constraints) MUST NOT reference any `local` type or `local` value. Violating this rule is a compile-time error (`E3003`).

## Annotations

Annotations (`@Name` or \texttt{@Name\{args\}}) attach metadata or semantic requirements to statements and declarations. Standard normative annotations include:
- `@pure`: forbids observable side effects and external mutation (Chapter `§ch:effects`).
- `@total` and \texttt{@decreasing\{param\}}: mandates termination verification (Chapter `§ch:termination`).
- `@inline`, `@tailrec`: compiler optimization or tail-call verification hints.
- \texttt{@lazyMode\{mode\}}: selects thread-safety mode for a `lazy` binding (Section `§sec:lazy-concurrency`).
- \texttt{@deprecated\{message := "..."\}}: marks a declaration deprecated.
