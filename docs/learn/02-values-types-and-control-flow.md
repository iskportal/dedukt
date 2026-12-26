# 2. Values, Bindings, and Control Flow

```{dk-status} implemented
:profile: Core
:spec: Chapters 5, 13, 15, 16, 19
All executable examples in this chapter are verified against DeduKt v0.9.6.
```

## Immutable Bindings (`:=`) vs. Local Mutation (`mut` and `<-`)

In DeduKt, bindings are **immutable by default**. You introduce a binding with `:=`, and you may omit the type annotation when the compiler can infer it directly from the right-hand side:

```dedukt
{
  answer : Int := 42;
  piApprox : Float64 := 3.141592653589793;
  active := true;
  println{answer};
}
```

When an algorithm genuinely benefits from local state—such as an accumulator loop—declare the binding with `mut` and update it with the reassignment arrow `<-`:

```dedukt
{
  mut acc : Int := 0;
  mut i : Int := 1;
  while (i <= 10) {
    acc <- acc + i;
    i <- i + 1;
  };
  println{acc};
}
```

Running this prints `55`.

### Why Three Symbols (`:=`, `<-`, `=`, `==`)?

DeduKt refuses to overload `=` for assignment or boolean comparison. Every equality/binding symbol has exactly one meaning across the entire language:

| Operator | Meaning | Example |
| :--- | :--- | :--- |
| `:=` | Introduce a new binding or definition | `x : Int := 10;` |
| `<-` | Reassign an existing `mut` binding | `acc <- acc + i;` |
| `==` | Computational equality returning `Bool` | `if (x == 10) { ... }` |
| `=` | Propositional equality returning `Prop` ({dk-profile}`Proof` only) | `a + 0 = a` |

Using `=` in `Core` or `Notation` is rejected with {dk-diag}`E0001` ({dk-rule}`CORE-EQ-001`), and attempting to reassign an immutable binding with `<-` is rejected statically ({dk-diag}`E4020`).

## The Numeric Tower: Exact vs. Floating-Point

Scientific code fails silently when exact mathematical constants are accidentally rounded into binary floating-point numbers. DeduKt prevents this by keeping **exact numeric types** strictly separate from **IEEE 754 floats** (Specification Chapters 13 & 33):

- **Exact integers:** `Nat` (non-negative), `Int` (unbounded/default integer), and fixed-width signed/unsigned integers (`Int8`..`Int64`, `UInt8`..`UInt64`).
- **Exact mathematical reals:** `Rational` and `Real`. Under bidirectional type checking ({dk-rule}`TYPE-LIT-002`), an unsuffixed decimal literal like `0.1` checked against `Real` or `Rational` stays the exact rational $\frac{1}{10}$—never a rounded binary float.
- **Hardware floats:** `Float32` and `Float64`. Mixing `Real` and `Float64` without an explicit conversion is rejected statically with {dk-diag}`E4040`.

## Expressions, Blocks, and Control Flow

Almost everything in DeduKt is an **expression** that produces a value.

### Value-Producing Expression Blocks

A block `{ stmt1; stmt2; finalExpr; }` evaluates its statements left-to-right and yields the value of its final expression. Every function body is simply a value-producing block (you may also use explicit `return expr;` for early exits):

```dedukt
{
  absVal : (n : Int) -> Int := {
    if (n < 0) {
      0 - n;
    } else {
      n;
    };
  };
  println{absVal{-17}};
}
```

### Branching (`if` / `else`) and Loops (`while`)

- `if (cond) { ... } else { ... }` requires `cond : Bool`. When used for its value, both branches must produce compatible types.
- `while (cond) { ... }` repeats while `cond : Bool` holds and evaluates to `Unit`.
- Definite initialization (Specification Chapter 16) ensures that no binding can be read before it is initialized ({dk-diag}`E3002`).

```{note}
The Pass-1 grammar also parses `for (i in iter)`, `break`, and `continue`, which are normatively specified in Chapter 16 but not yet lowered by the v0.9.6 compiler. Use `while` loops for iteration in executable code today.
```

## Common Pitfalls & Diagnostics

- **Missing semicolon ({dk-diag}`E2001`):** Even the final expression inside a block or after a closing `}` of an `if`/`while` statement takes a trailing `;`.
- **Reassigning an immutable binding:** Declare `mut x : Int := 0;` before writing `x <- 1;`.
- **Using `=` instead of `==` or `:=`:** Remember `:=` binds, `<-` mutates, `==` compares at runtime, and `=` states a mathematical proposition.

## What's Next

In [Chapter 3: Contexts, Records, and Algebraic Data](03-contexts-and-data-modeling), you will learn how DeduKt models structured data with **contexts**, **sealed sum types**, and exhaustive **`when` pattern matching**.
