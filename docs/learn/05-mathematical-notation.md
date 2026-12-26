# 5. Custom Mathematical Notation & Precedence

```{dk-status} implemented-ts
:profile: Notation
:spec: Chapters 20–21
Extensible notation elaboration, precedence DAGs, circumfix delimiters, braced scripts, and operator inspection (`?`/`??`) are implemented in the TypeScript reference toolchain (`npm run dedukt`).
```

Scientific domains depend on domain-specific notation—cross products, inner products `⟨u, v⟩`, norms `‖v‖`, tensor indices `T_{i}^{j}`, and partial derivatives `\partial_{x}`. Traditional languages force you either to give up notation (`vec_cross(u, v)`) or to use fragile, untyped text macros.

DeduKt takes a third path: **type-directed, scoped surface notation**.

## The Surface-Interface Principle

In DeduKt, custom notation is strictly a **surface-language interface** to existing typed functions and expressions (Specification Chapter 20). It is never a textual preprocessor and never an independent rewriting engine:

- Pass 1 (`DeduKtParser.g4`) parses source text into a syntax-preserving surface tree without knowing which user operators are in scope.
- Pass 2 (the type-directed elaborator, Specification Chapter 21) resolves active notations from the lexical scope and `using` imports, checks precedence and types, and emits a **Canonical AST** identical to hand-written `Core` calls.

## Declaring Notations and Precedence Partial Orders

Notations are introduced with the reserved keyword `notation` over syntactic categories (`Term`, `Index`, `Name`, `Literal`):

```dedukt
// Example: binding a custom infix operator to an existing typed function
cross : (u : Vec3, v : Vec3) -> Vec3 := { ... };
notation<a : Term, b : Term> cross{a, b} = a cross b;
```

Instead of forcing every library in the ecosystem onto a single fragile 0–100 integer precedence scale, DeduKt orders operators using a **directed acyclic precedence graph (DAG)**:

- You declare explicit ordering relations only where they are mathematically meaningful (e.g., `Mul` tighter than `Add`).
- Cycles in precedence declarations are rejected with {dk-diag}`E5001`.
- Mixing two operators whose precedences are **incomparable** without explicit parentheses is rejected with {dk-diag}`E5002`—eliminating silent precedence bugs across independent libraries.
- Chaining non-associative operators (like `a < b < c` unless explicitly defined) emits {dk-diag}`E5006`.
- Rebinding `=` as a user operator is strictly forbidden across all profiles ({dk-diag}`E5003`).
- Non-linear notation patterns (repeating the same metavariable twice in a pattern) emit {dk-diag}`E5010`.

## Braced Scripts, Circumfix, and Juxtaposition

To keep mathematical syntax readable without lexer hacks, DeduKt enforces three clean rules:

1. **Always-braced scripts:** Subscripts (`x_{i}`) and superscripts (`x^{2}`) always require braces `{...}`. This keeps `_` in identifiers (`my_var`) completely unambiguous from mathematical subscripts.
2. **Circumfix delimiters:** Absolute values `|e|`, norms `‖e‖`, and inner-product brackets `⟨a, b⟩` are first-class surface forms elaborated against active notations in scope.
3. **Type-directed juxtaposition:** Adjacent expressions (such as `2 x` or `A v`) are elaborated only when a unique, well-typed juxtaposition reading exists; missing or ambiguous readings emit {dk-diag}`E5004`, {dk-diag}`E5007`, or {dk-diag}`E5008`.

## Sequential Backtick Pipelines (`` ` ``)

When chaining transformations on an expression—common in symbolic derivations and data pipelines—the backtick operator `` ` `` performs left-associative `_`-binding sequential composition:

```dedukt
// Conceptual desugaring:
// A ` f{_} ` g{_} ==> _1 := A; _2 := f{_1}; g{_2}
//
// When a continuation starts with a binary operator and omits `_`,
// `_` is prepended automatically:
// A + B ` + C ==> _1 := A + B; _1 + C
```

Outside a backtick continuation or a `when` pattern, a bare `_` in expression position is rejected with {dk-diag}`E2005`.

## Inspecting Live Operators (`?` and `??`)

Because notation is scoped and overloaded, DeduKt lets you ask the compiler directly what any operator means in the current scope:

- `+?` returns a deterministic list of `NotationInfo` summaries (fixity, precedence node, declaring scope).
- `+??` returns full `NotationDetail` records (including patterns and target signatures).

## What's Next

Custom notation lets you *write* mathematics naturally. [Chapter 6: Symbolic Computation with `Expr<T>`](06-symbolic-quotation) shows how to *inspect, construct, and transform* typed mathematical expressions programmatically.
