# Chapter 17: Functions, Currying, and Closures

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Expressions, Functions, and Control Flow
```

## Function Signatures and Curried vs.\ Product Calls

Function parameters are bound in the type header:

```dedukt
// Curried function: A -> B -> C
addCurried : (x : Int64) -> (y : Int64) -> Int64 := { x + y; };

// Multi-parameter (product-style) function: (x : A, y : B) -> C
addPair : (x : Int64, y : Int64) -> Int64 := { x + y; };
```

To resolve defect `EXPR-03`, DeduKt defines the exact calling convention between curried arrows and multi-parameter functions:

(dk-rule-func-call-001)=
- `[FUNC-CALL-001]` A multi-parameter signature `(x : A, y : B) -> C` expects a 2-argument call \texttt{f\{a, b\}} (or named \texttt{f\{x := a, y := b\}}). It does *not* implicitly curry when given 1 argument unless a default argument exists for `y`.

(dk-rule-func-call-002)=
- `[FUNC-CALL-002]` A curried function `f : (x : A) -> (y : B) -> C` MAY be invoked either one argument at a time (\texttt{f\{a\}\{b\}}, where \texttt{f\{a\}} returns a function of type `(y : B) -> C`) or via **auto-peeling multi-argument application** \texttt{f\{a, b\}}, which elaborates strictly to \texttt{(f\{a\})\{b\}}.

(dk-rule-func-call-003)=
- `[FUNC-CALL-003]` A function taking a single product-type parameter `g : (p : A . B) -> C` expects a single argument of product type `A . B`; \texttt{g\{a, b\}} does NOT auto-pack into a product.

## Anonymous Functions and Closures

An anonymous function \texttt{(x : A) -> B := \{ ... \}} or zero-parameter thunk \texttt{() -> B := \{ ... \}} (resolving O5) captures free variables from enclosing scopes lexically:

(dk-rule-func-clos-001)=
- `[FUNC-CLOS-001]` Immutable bindings are captured by value; `mut` bindings are captured by mutable cell reference (forbidden if the closure's function type is pure).

(dk-rule-func-clos-002)=
- `[FUNC-CLOS-002]` `return` inside an anonymous function returns from that anonymous function, never non-locally from an enclosing function.
