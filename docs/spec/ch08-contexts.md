# Chapter 8: Contexts

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Contexts and Object Model
```

Contexts are the single structural building block of DeduKt. A context unifies records, modules, algebraic structures, parameterized templates, and objects.

## Context Literals vs.\ Expression Blocks

(dk-rule-ctx-mode-001)=
- `[CTX-MODE-001]` A context literal evaluates its declarations and yields a context instance whose fields are its public declarations.

(dk-rule-ctx-mode-002)=
- `[CTX-MODE-002]` An expression block executes sequentially and yields the value of its final expression statement, or `()`. Classification follows `[PAR-BLOCK-001]`.

(dk-rule-ctx-mode-003)=
- `[CTX-MODE-003]` `return` is valid only inside a function body (`E3010`).

## Context Types, Templates, and Construction

A context containing only concrete definitions defines a singleton context instance. A context containing one or more abstract declarations (e.g., `x : Real;`) defines a **context type** (also called a *template*) that can be instantiated via `callArgs`:

```dedukt
Point := {
    x : Real;
    y : Real;
    normSq : Real := x * x + y * y;
};

// Positional construction (matches abstract declarations in textual order)
p1 : Point := Point{3, 4};

// Named construction (order-independent, resolves PAR-08)
p2 : Point := Point{y := 4, x := 3};
```

(dk-rule-ctx-inst-004)=
- `[CTX-INST-004]` **Templates are constructors.** A template $C$ with abstract members $x_1{:}T_1,\dots,x_n{:}T_n$ (its parameters, in textual order) used as a value denotes its constructor, of type $(x_1{:}T_1,\dots,x_n{:}T_n)\to C$. Applying it constructs an instance of $C$. Its effect set is the union of the effects of the non-`lazy` member initializers. A constructor of a variant of a `sealed` type also returns the variant type $C$; conversion to the parent is by injection (`[IND-VAR-003]`).

(dk-rule-ctx-inst-001)=
- `[CTX-INST-001]` Positional arguments in \texttt{C\{e1, e2, ...\}} bind to the public abstract (non-defaulted) members of `C` in their textual declaration order.

(dk-rule-ctx-inst-002)=
- `[CTX-INST-002]` Named arguments \texttt{C\{f1 := e1, f2 := e2\}} MAY appear in any order and MAY override defaulted concrete members of `C`. Mixing positional and named arguments is permitted only if all positional arguments precede all named arguments.

(dk-rule-ctx-inst-003)=
- `[CTX-INST-003]` Every abstract member of `C` MUST receive a value during construction; omitting a required abstract member or supplying an unknown field name is a compile-time error (`E3011`).

## Value Semantics, Identity, and Equality

(dk-rule-ctx-id-001)=
- `[CTX-ID-001]` **Unified equality semantics for contexts:** Immutable context instances (no `mut` members) have **value semantics**. Their equality is governed uniformly across three layers: (a) *definitional equality* ($\equiv$, Ch. `§ch:def-eq`) equates instances member-wise via $\eta$-equivalence; (b) *propositional equality* (`=`, Ch. `§ch:propositions`) holds iff all public fields are propositionally equal; and (c) *computational equality* (`==`) uses the in-scope `EqDec<C>` witness (synthesized automatically for immutable contexts whose fields all have `EqDec` witnesses, or overridden by an explicit scoped witness per Ch. `§ch:properties`).

(dk-rule-ctx-id-002)=
- `[CTX-ID-002]` A context instance containing at least one `mut` field has **mutable reference identity**: copying a binding aliases the same underlying mutable cell storage, and passing it to a `@pure` function as a mutable handle is forbidden (Chapter `§ch:effects`).

(dk-rule-ctx-id-003)=
- `[CTX-ID-003]` Implementations MUST NOT expose raw memory addresses as observable language values; structural equality is defined by member equality (or an explicit `Eq` witness), never by pointer address for immutable contexts.

## Context Extension, Composition, and Overriding

A context MAY extend or compose existing contexts via `using` or subtype refinement:

```dedukt
Point3D <: Point := {
    using Point;
    z : Real;
    normSq : Real := x * x + y * y + z * z;
};
```

(dk-rule-ctx-ext-001)=
- `[CTX-EXT-001]` When a context declares `B <: A` and includes `using A;`, all abstract and concrete members of `A` are inherited into `B`.

(dk-rule-ctx-ext-002)=
- `[CTX-EXT-002]` A concrete member of `A` MAY be overridden in `B` only if the overriding declaration has a subtype of the original member's type (covariant return / contravariant parameter types for functions). Changing a `mut` field to immutable or vice versa is a compile-time error (`E3012`).

(dk-rule-ctx-ext-003)=
- `[CTX-EXT-003]` Diamond composition (inheriting the same ancestor member through two paths) is valid if both paths refer to the same original definition; if two distinct concrete definitions collide without an explicit disambiguating override in the derived context, compilation MUST fail (`E3013`).

## Two-Phase Dependent Member Initialization

When a derived context overrides a concrete field or supplies an abstract field that another inherited concrete field depends on, naive eager evaluation could observe an uninitialized or stale value. DeduKt specifies deterministic two-phase initialization:

(dk-rule-ctx-init-001)=
- `[CTX-INIT-001]` **Phase 1 (Slot Binding):** All constructor arguments (positional and named) are evaluated left-to-right in the caller's environment and bound to their target slots in the new context instance.

(dk-rule-ctx-init-002)=
- `[CTX-INIT-002]` **Phase 2 (Derived Member Evaluation):** All remaining non-`lazy` concrete members—using the most-derived overriding definition for each overridden slot—are evaluated in topological dependency order (breaking independent ties by textual declaration order).

(dk-rule-ctx-init-003)=
- `[CTX-INIT-003]` If Phase 2 detects a cyclic dependency among non-`lazy` concrete members (e.g., `a := b + 1; b := a + 1;`), compilation MUST reject the context with a cyclic-initialization error (`E3002`). Breaking a cycle requires marking at least one participating member `lazy`.

## Structural vs.\ Nominal Subtyping of Contexts

(dk-rule-ctx-sub-001)=
- `[CTX-SUB-001]` Anonymous structural context types (\texttt{\{ x : Real; y : Real; \}}) use **width and depth structural subtyping**: a context type $C_1$ is a subtype of $C_2$ ($C_1 \mathrel{<:} C_2$) if for every public member $m : T_2$ in $C_2$, $C_1$ has a public member $m : T_1$ with $T_1 \mathrel{<:} T_2$ (and identical mutability invariant: mutable fields are invariant in type).

(dk-rule-ctx-sub-002)=
- `[CTX-SUB-002]` Named `sealed` and `enum` types use **nominal subtyping**: two distinct `sealed` or `enum` definitions with identical fields are NOT subtypes of one another.

(dk-rule-ctx-sub-003)=
- `[CTX-SUB-003]` Property witnesses attached via `::` are *nominal*: having fields that happen to match the names of a property `Group` does NOT automatically make a type a `Group` without an explicit witness (Chapter `§ch:properties`).

(dk-rule-ctx-sub-004)=
- `[CTX-SUB-004]` **Named non-`sealed` context types:** An ordinary named context definition without `sealed` or `enum` (e.g., \texttt{Point := \{ x : Real; y : Real; \};}) is a **transparent structural alias**: two distinct non-`sealed` named context types with identical public member signatures are mutually subtypes ($A \mathrel{<:} B$ and $B \mathrel{<:} A$), and any structural subtype satisfies them. Authors requiring nominal opacity MUST mark the type `sealed` or `enum`.
