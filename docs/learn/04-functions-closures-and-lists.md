# 4. Functions, Closures, UFCS, and Persistent Lists

```{dk-status} implemented
:profile: Core
:spec: Chapters 12, 17, 18
All executable examples in this chapter are verified against DeduKt v0.9.6.
```

## Functions and First-Class Closures

Functions in DeduKt are first-class values. Their types are written `(Param1, Param2) -> ReturnType` (with optional parameter names for clarity and dependent signatures), and anonymous functions—including zero-parameter lambdas `() -> T := { ... }`—capture variables from their enclosing lexical scope:

```dedukt
{
  applyTwice : (f : (Int) -> Int, x : Int) -> Int := {
    f{f{x}};
  };

  offset : Int := 5;
  addOffset : (n : Int) -> Int := (n : Int) -> Int := { n + offset; };
  println{applyTwice{addOffset, 10}};
}
```

Output: `20`.

Because DeduKt uses **bidirectional type checking** (Specification Chapter 9), when you pass a lambda directly into a function whose parameter type is known, the compiler can propagate expected parameter types inward.

## Persistent Lists and Higher-Order Iteration

`List<T>` in DeduKt is persistent (immutable): pushing an element returns a new list snapshot without mutating earlier bindings. Here is a higher-order `mapSum` combining persistent `List<Int>` operations with a capturing closure:

```dedukt
{
  mapSum : (xs : List<Int>, f : (Int) -> Int) -> Int := {
    mut acc : Int := 0;
    mut i : Int := 0;
    while (i < listLen{xs}) {
      acc <- acc + f{listGet{xs, i}};
      i <- i + 1;
    };
    return acc;
  };

  mut xs := listEmptyInt{};
  xs <- listPush{xs, 1};
  xs <- listPush{xs, 2};
  xs <- listPush{xs, 3};

  scale : Int := 10;
  println{mapSum{xs, (v : Int) -> Int := { v * scale; }}};
}
```

Output: `60`.

## Extension Functions and UFCS

DeduKt supports **Uniform Function Call Syntax (UFCS)** (Specification Chapter 18): any free function whose first parameter matches a receiver type can be called in postfix dot notation (`x.f{y}` resolves against `f{x, y}`).

Candidate collection follows deterministic scope rules and normative overload resolution; if no overload matches, the compiler reports {dk-diag}`E4030`, and if two candidates tie in specificity, it reports {dk-diag}`E4031`.

## Generics, Principal Instantiation, and Variance

Generic declarations parameterize over types, compile-time values (such as tensor dimensions), effects, and universe levels (Specification Chapter 12):

```dedukt
id<T> : (x : T) -> T := { x; };
```

Three rules govern generic type inference and subtyping:

1. **Principal instantiation:** When type arguments are omitted at a call site, DeduKt computes the unique principal solution—the least upper bound (LUB) of lower bounds, never silently defaulting to `Any`. Under-constrained, conflicting, or ambiguous instantiations report {dk-diag}`E4060`, {dk-diag}`E4061`, or {dk-diag}`E4062`.
2. **Explicit variance annotations (`in` / `out`):** Generic parameters may be marked covariant (`out T`, as in `Option<out T>`) or contravariant (`in T`). Violating declared variance polarity emits {dk-diag}`E4063`.
3. **No implicit variance-lifted coercion on sealed sums:** Even though `Circle` upcasts to `Shape`, `List<Circle>` does **not** implicitly coerce to `List<Shape>` in v0.9/v1.0—convert elements explicitly when needed.

## What's Next

You now have a solid command of DeduKt's general-purpose `Core` profile. Next, **Part II** enters DeduKt's symbolic dimension: [Chapter 5: Custom Mathematical Notation & Precedence](05-mathematical-notation).
