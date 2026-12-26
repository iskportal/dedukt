# 3. Contexts, Records, and Algebraic Data

```{dk-status} implemented
:profile: Core
:spec: Chapters 8, 25
All executable examples in this chapter are verified against DeduKt v0.9.6.
```

## Contexts: One Abstraction for Records, Templates, and Modules

Many languages invent separate constructs for structs, namespaces, modules, and typeclass dictionaries. DeduKt unifies them into a single concept: the **context** (Specification Chapter 8).

A named context declaration defines both a **record type** and its **constructor**:

```dedukt
{
  Point := {
    x : Int;
    y : Int;
  };

  normSq : (p : Point) -> Int := {
    p.x * p.x + p.y * p.y;
  };

  // Named construction (order-independent)
  p : Point := Point{y := 4, x := 3};
  println{normSq{p}};
}
```

Output: `25`.

### Nested Contexts and Field Projection

Contexts compose naturally as fields of other contexts, and field access chains left-to-right (`s.stop.x`):

```dedukt
{
  Vec2 := { x : Int; y : Int; };
  Segment := { start : Vec2; stop : Vec2; };

  manhattan : (s : Segment) -> Int := {
    mut dx : Int := s.stop.x - s.start.x;
    mut dy : Int := s.stop.y - s.start.y;
    if (dx < 0) { dx <- 0 - dx; };
    if (dy < 0) { dy <- 0 - dy; };
    dx + dy;
  };

  a : Vec2 := Vec2{1, 5};
  b : Vec2 := Vec2{4, 1};
  s : Segment := Segment{a, b};
  println{manhattan{s}};
}
```

Output: `7`.

## Algebraic Data Types with `sealed`

To represent a closed set of alternatives—such as geometric shapes, AST nodes, or `Option`/`Result`—combine variant contexts with `+` inside a `sealed` declaration (Specification Chapter 25):

```dedukt
{
  Circle := { r : Int; };
  Square := { side : Int; };
  sealed Shape := Circle + Square;

  measure : (s : Shape) -> Int := {
    when (s) {
      Circle{r} -> r * r * 3;
      Square{side} -> side * side;
    };
  };

  s : Shape := Square{side := 5};
  println{measure{s}};
}
```

Output: `25`.

### Why Variants Are First-Class Types

Unlike languages where enum cases only exist inside a single parent sum, every variant in DeduKt (`Circle`, `Square`) is an ordinary context type:

- A variant value automatically upcasts to any `sealed` sum that includes it (e.g., passing `Square{side := 5}` where `Shape` is expected).
- A single payload context may belong to **multiple** `sealed` sums (`sealed Shape := Circle + Square;` and `sealed Round := Circle + Ellipse;`), with distinct injection identities per `(Variant, Sum)` pair.
- Unsafe downcasting from `Shape` back to `Circle` without pattern matching is rejected statically.

## Exhaustive Pattern Matching with `when`

`when (scrutinee) { ... }` inspects sealed sums, `Bool`, `Int`, or `String` values and binds payload fields cleanly. If you omit a variant and provide no catch-all branch (`_` or `other`), the compiler rejects the program statically ({dk-diag}`E4020`).

Here is a complete 4-variant arithmetic operation evaluator verified on DeduKt v0.9.6:

```dedukt
{
  Lit := { v : Int; };
  Add := { a : Int; b : Int; };
  Sub := { a : Int; b : Int; };
  Mul := { a : Int; b : Int; };
  sealed Op := Lit + Add + Sub + Mul;

  evalOp : (op : Op) -> Int := {
    when (op) {
      Lit{v} -> v;
      Add{a, b} -> a + b;
      Sub{a, b} -> a - b;
      Mul{a, b} -> a * b;
    };
  };

  println{evalOp{Lit{7}}};
  println{evalOp{Add{10, 5}}};
  println{evalOp{Sub{10, 3}}};
  println{evalOp{Mul{6, 7}}};
}
```

Running this prints:

```text
7
15
7
42
```

### Wildcards and Ignoring Fields

- Use `_` inside a destructuring pattern (`Add{a, _} -> a;`) to ignore a specific field.
- Use `other -> ...;` or `_ -> ...;` as the final arm of a `when` expression to handle remaining cases.

## What's Next

Now that you can define rich data types, [Chapter 4: Functions, Closures, UFCS, and Persistent Lists](04-functions-closures-and-lists) covers higher-order programming, closures, extension calls, persistent lists, and generics.
