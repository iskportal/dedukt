# Chapter 15: Expressions and Evaluation Order

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Expressions, Functions, and Control Flow
```

## Expression Evaluation Order

(dk-rule-expr-ord-001)=
- `[EXPR-ORD-001]` DeduKt specifies strict **left-to-right** eager evaluation order for all sub-expressions, call arguments (positional and named, in textual source order), list elements, binary operator operands, and receiver-before-argument chains.

(dk-rule-expr-ord-002)=
- `[EXPR-ORD-002]` Short-circuiting logical operators `&&` and `||` evaluate their left operand first and evaluate their right operand if and only if the left operand is `true` (for `&&`) or `false` (for `||`).

(dk-rule-expr-ord-003)=
- `[EXPR-ORD-003]` A postfix member access `e.m` evaluates `e` once before selecting member `m` or passing `e` as the leftmost receiver argument to extension function `m`.

## Primary, Postfix, and Indexing Expressions

Postfix suffixes (`.name`, `<typeArgs>`, \texttt{\{callArgs\}}, `[index]`, \texttt{_\{sub\}}, `^ sup`) associate strictly left-to-right and bind tighter than every prefix, infix, or postfix operator in `operatorChain`.

(dk-rule-expr-idx-001)=
- `[EXPR-IDX-001]` Indexing `a[i1, i2]` elaborates to a call to the in-scope `IndexGet` member or extension \texttt{a.get\{i1, i2\}}. In an `assignableTarget` on the left of `<-`, `a[i1, i2] <- v;` elaborates to \texttt{a.set\{i1, i2, v\}}.

(dk-rule-expr-scr-001)=
- `[EXPR-SCR-001]` Subscript \texttt{e_\{i\}} and superscript `e^ k` attach to their immediate base `postfixExpr` and elaborate via active `Subscript` / `Superscript` notation declarations (Chapter `§ch:notation-model`).
