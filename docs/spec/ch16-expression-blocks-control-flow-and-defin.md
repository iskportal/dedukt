# Chapter 16: Expression Blocks, Control Flow, and Definite Initialization

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Expressions, Functions, and Control Flow
```

## Value-Producing Expression Blocks (`exprBlock
)`

(dk-rule-expr-blk-001)=
- `[EXPR-BLK-001]` An `exprBlock` executes its statements sequentially. If the final statement is an `expressionStatement` `e;`, the block's type and runtime value are those of `e`. If the block is empty or its final statement is a declaration, mutation, or loop, the block's type is `Unit` and its value is `()`.

(dk-rule-expr-blk-002)=
- `[EXPR-BLK-002]` A \texttt{do \{ ... \}} expression introduces an explicit `exprBlock` anywhere a primary expression is expected, preventing ambiguity with `contextLiteral`.

## Branching, Pattern Matching, and Loops

(dk-rule-expr-if-001)=
- `[EXPR-IF-001]` In `if (c) b1 else b2`, `c` MUST have type `Bool`. When `if` is used as a value (non-`Unit` expected type), the `else` branch is mandatory. An `if` without `else` has type `Unit`.

(dk-rule-expr-when-001)=
- `[EXPR-WHEN-001]` A \texttt{when (s) \{ ... \}} expression evaluates subject `s` once and tests branches top-to-bottom. Each branch may carry an optional guard `if guardExpr`. When `when` is used as an expression (non-`Unit`), branches MUST be provably exhaustive (over `Bool`, `enum`, or `sealed` variants, or ending in `else ->`); non-exhaustive `when` expressions are a compile-time error (`E4020`).

(dk-rule-expr-pat-001)=
- `[EXPR-PAT-001]` **Normative `BinderOrConstPattern` resolution:** An unqualified identifier `id` in a `when` pattern resolves to an existing immutable constant or nullary `enum` variant in scope if and only if `id` begins with a Unicode uppercase letter (\texttt{\ p\{Lu\}}) or is qualified (`M.id`). Any unqualified lowercase identifier introduces a fresh pattern binder (shadowing outer bindings in that branch).

(dk-rule-expr-loop-001)=
- `[EXPR-LOOP-001]` `[label:] while (c) block;` and `[label:] for (x in iter) block;` are statements producing `Unit`. An optional leading `IDENT :` attaches a loop label; \texttt{break\{label\};} and \texttt{continue\{label\};} target the enclosing loop bearing `label` (or the nearest enclosing loop when unlabeled) and have static type `Nothing`.

(dk-rule-expr-ret-001)=
- `[EXPR-RET-001]` `return e;` exits the **nearest enclosing function** (named or anonymous) with value `e`, which MUST check against the function's return type. `return;` is valid only when the return type is `Unit`. Using `return` outside any function body (such as at file top level or inside a `contextLiteral`) is a compile-time error (`E3010`).

## Control-Flow Graph and Definite Initialization (VIA)

DeduKt adopts a static Variable Initialization Analysis (VIA) over the intra-procedural Control-Flow Graph (CFG) modelled on the Kotlin specification:

(dk-rule-expr-via-001)=
- `[EXPR-VIA-001]` Every local binding and `mut` variable MUST be definitely initialized on every control-flow path reaching a read of that variable; otherwise compilation fails (`E3002`).

(dk-rule-expr-via-002)=
- `[EXPR-VIA-002]` Any code following an expression of type `Nothing` (`return`, `throw`, `break`, `continue`) is statically unreachable and SHOULD produce a warning (`W3001`).

(dk-rule-expr-via-003)=
- `[EXPR-VIA-003]` Every path through a non-`Unit` function body MUST either end in a value-producing final expression or terminate via `return`/`throw`; missing returns are a compile-time error (`E4021`).
