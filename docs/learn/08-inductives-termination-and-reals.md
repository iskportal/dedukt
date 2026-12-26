# 8. Inductive Types, Totality, and Exact `Real` Certificates

```{dk-status} implemented
:profile: Proof
:spec: Chapters 13, 25, 26
Strict positivity (`E6001`), `@total`/`@decreasing` termination (`E6002`), impurity exclusion (`E6003`), and `Real` certificate gates (`E6004`) are verified directly by `dkc check --proof` and `dedukt check --proof`.
```

In a general-purpose language, infinite recursion or non-positive recursive types are merely runtime bugs. In a proof assistant, they destroy logical consistency (allowing a proof of `False`). DeduKt enforces three mechanical soundness gates inside the `DeduKt-CIC` kernel.

## 1. Strict Positivity (`E6001`)

An inductive `sealed` type is valid in the kernel only if the type being defined never appears to the **left of a function arrow** in any of its constructors (Specification Chapter 25).

**Accepted** (positive recursive & nested positive types):

```dedukt
{
  Zero := {};
  Succ := { pred : PeanoNat; };
  sealed PeanoNat := Zero + Succ;

  Node := { label : Nat; children : List<Rose>; };
  sealed Rose := Node;
}
```

**Rejected with {dk-diag}`E6001`:**

```dedukt
{
  Bad := { f : (x : Bad) -> Int; };
  sealed Bad := Bad;
}
```

Running `dkc check --proof` immediately reports:

```text
E6001: non-strictly-positive occurrence of Bad in variant Bad
```

Likewise, mutable fields inside a kernel inductive variant are rejected with {dk-diag}`E6003`.

## 2. Separation of `@pure` and `@total`, and `@decreasing` (`E6002`)

DeduKt explicitly separates **purity** (`@pure`: no side effects or FFI) from **totality** (`@total`: pure **and** guaranteed to terminate on all inputs, Specification Chapter 26).

To prove termination of recursive `@total` functions, annotate the strictly decreasing parameter with `@decreasing{param}`:

```dedukt
{
  @total @decreasing{n}
  fact : (n : Int) -> Int := {
    if (n <= 1) {
      1;
    } else {
      n * fact{n - 1};
    };
  };

  @total @decreasing{n}
  ilog2 : (n : Int) -> Int := {
    if (n <= 1) {
      0;
    } else {
      1 + ilog2{n / 2};
    };
  };

  theorem fact_5 : (fact{5} == 120) := refl;
  theorem log_16 : (ilog2{16} == 4) := refl;
}
```

`dkc check --proof` verifies both termination measures and both theorems:

```text
dkc check --proof: ok (2 theorem(s), 0 inductive(s), 0 axiom(s), 2 total fn(s))
```

By contrast, any non-decreasing self-call or unbounded `while` loop inside `@total` is rejected with {dk-diag}`E6002`:

```dedukt
{
  @total @decreasing{n}
  loopy : (n : Int) -> Int := { loopy{n + 1}; };
}
```

```text
E6002: recursive call to loopy does not strictly decrease n
```

And calling an impure function (`println`, `readFile`, etc.) inside `@total` is rejected with {dk-diag}`E6003`.

## 3. Exact `Real` Arithmetic and One-Way Certificates (`E6004`)

In classical mathematics, `y != 0` (`NonZero{y} : Prop`) suffices to define $x / y$. Computationally, however, knowing classically that a real number is non-zero does not tell an algorithm *how many digits* to inspect before it can bound $y$ away from zero.

DeduKt resolves this cleanly with **one-way certificates** (Specification Chapter 13):

- **Logical predicate:** `NonZero{y} : Prop` (non-computational).
- **Computational witnesses:** `SeparationWitness{y}` and `PositivityWitness{y}` (carry an explicit rational separation bound).
- Computational witnesses imply `NonZero{y}`, **never the reverse** ({dk-rule}`REAL-DEN-005`).

Executable division on `Real` therefore requires a computational `SeparationWitness`:

```dedukt
safe : (x : Real, y : Real, w : SeparationWitness{y}) -> Real := {
  divide{x, y, w};
};
```

Attempting to invoke a certificate-requiring `Real` operation in executable code with only a logical predicate (or without a witness) is rejected with {dk-diag}`E6004`.

## What's Next

[Chapter 9: Properties, Witnesses, and Universe Polymorphism](09-properties-witnesses-and-universes) completes Part III by explaining how DeduKt organizes algebraic structures (like rings, vector spaces, and ordering) and stratified universes without global coherence headaches.
