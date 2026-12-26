# Chapter 13: Built-in and Standard Core Types

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Type System
```

- **Top, Bottom, and Unit:** `Any` (supertype of all computational types), `Nothing` (uninhabited subtype of all types, returned by `throw`, `break`, `continue`, `return`), and `Unit` (singleton type with unique value `()`).
- **Primitives:** `Bool` (`true`, `false`), `Char` (Unicode scalar value), `String` (immutable UTF-8 sequence).
- **Exact Mathematical Numbers vs.\ Machine Floating-Point:** DeduKt strictly separates four numeric/symbolic domains:
- `Nat` ($\mathbb{N}$), `Int` ($\mathbb{Z}$), and `Rational` ($\mathbb{Q}$): exact, arbitrary-precision, fully computable arithmetic with decidable `==` and `<`.

(dk-rule-num-real-006)=
- `Real` ($\mathbb{R}$): an abstract exact real-number domain. It is one type in every profile, a **computable-real interface** backed by interval refinement; `Proof` adds axioms for reasoning about it (`[NUM-REAL-006]`–`[NUM-REAL-009]`):

(dk-rule-num-real-002)=
- `[NUM-REAL-002]` **Effective Cauchy-interval representation:** In every profile, a runtime `Real` value is an effective approximation oracle $x : (\text{bits} : `Nat`) \to `RationalInterval`$ satisfying nested outward-rounded containment: for all $b \in \mathbb{N}$, $lo(b) \le lo(b+1) \le x \le hi(b+1) \le hi(b)$ and $hi(b) - lo(b) \le 2^{-b}$. Total computable operations are \texttt{Real.fromRational\{q\}}, `Real.pi`, `Real.e`, `+`, `-`, `*`, `exp`, `sin`, `cos`, and `atan`.

(dk-rule-num-real-003)=
- `[NUM-REAL-003]` **Undecidable exact comparisons forbidden:** Because exact equality and ordering on arbitrary computable reals are undecidable, `==`, `!=`, `<`, `<=`, `>`, and `>=` on `Real` MUST be rejected statically with `E4042`.

(dk-rule-num-real-004)=
- `[NUM-REAL-004]` **Constructive domain separation for partial operations (`/`, `sqrt`, `log`):** Because testing $y = 0$ is undecidable, partial operations MUST NOT claim to decide exact zero. Instead, `Core` provides: (a) operations requiring an explicit computational certificate (`[CERT-COMP-001]`), and (b) bounded-search constructors \texttt{divApprox\{x, y, maxBits\}}, \texttt{sqrtApprox\{x, maxBits\}}, \texttt{logApprox\{x, maxBits\}} returning `Result<Real, DomainSeparationError>` if separation is not established within `maxBits`.

(dk-rule-num-real-005)=
- `[NUM-REAL-005]` **Interval refinement and IEEE 754 projection:** \texttt{x.approx\{bits\}.sign\{\}} returns `enum IntervalSign := Pos + Neg + Indeterminate` ($0 \in [lo, hi]$ yields `Indeterminate`). Conversion to IEEE 754 uses \texttt{x.toFloat64\{maxBits : Nat := 1024\} -> Result<Float64, MidpointPrecisionError>}, returning `Ok` only when $x.`approx`\{b\}$ ($b \le `maxBits`$) determines a unique nearest-even `Float64`.
- `[NUM-REAL-006]` **One type, two interpretations.** `Real` is one type with the same static typing in every profile. Its *logical* interpretation and its *runtime* representation are distinct and related by denotation (Section `§sec:real-model`).

(dk-rule-num-real-008)=
- `[NUM-REAL-008]` **Representation-dependent operations.** `approx`, `sign` of an approximation, `toFloat64`, `separate`, `divApprox`, `sqrtApprox` and `logApprox` can return different results for oracles denoting the same number. They are executable but are not kernel constants: a proposition or proof term that mentions one, directly or through a definition, MUST be rejected (`E6003`).

(dk-rule-num-real-007)=
- `[NUM-REAL-007]` **Proof-level meaning** is given by `[REAL-LOG-001]`; runtime values are related to it only through denotation.

(dk-rule-num-real-009)=
- `[NUM-REAL-009]` A model in which the axioms, the denotation rules and the exclusion rule hold together is an open obligation (`O-REAL-MODEL`).
- `Float32` / `Float64`: IEEE 754 binary32 / binary64 machine arithmetic.
- `Expr<T>`: first-class symbolic representation of a canonical expression of type `T` (not itself a number until evaluated).
- **Fixed-Width Machine Numbers:** `Int32`, `Int64`, `UInt32`, `UInt64`, IEEE 754 binary floating-point `Float32` and `Float64`. Implicit widening between `Real` and `Float64` is FORBIDDEN (Chapter `§ch:numerical`).
- **Algebraic Error and Option Types:** `Option<out T>` (\texttt{Some\{value\}} + `None`), `Result<out T, out E>` (\texttt{Ok\{value\}} + \texttt{Err\{error\}}), and `Throwable` (base type for exceptions). Note that `?` is reserved for notation inspection; nullable shorthand `T?` is NOT part of DeduKt.
- **Symbolic and Numeric Primitives:** `Expr<T>` (built-in canonical symbolic expression tree, Chapter `§ch:symbolic`) and `Tensor<T, Shape>` (multi-dimensional numeric array, Chapter `§ch:numerical`).

## Mathematical and Computational `Real
`

(dk-rule-real-log-001)=
- `[REAL-LOG-001]` Logically, `Real` denotes the classical complete ordered field $\mathbb R$, including non-computable numbers. The kernel constant `Real` carries the audited axioms (`[PROOF-AX-001]`) of a complete ordered field in `dedukt.proof`: the field laws (inverses for every $x$ with $x=0$ false), a total order `Real.Le` compatible with `+` and `*`, and the least-upper-bound property. Inequality is `Not<x = y>`; `E4042` concerns the `Bool`-valued operators only.

(dk-rule-real-den-001)=
- `[REAL-DEN-001]` A runtime value is an oracle $o$ as in `[NUM-REAL-002]`. It *denotes* $r\in\mathbb R$, written $o\Vdash r$, iff $lo_o(b)\le r\le hi_o(b)$ for every $b$.

(dk-rule-real-den-002)=
- `[REAL-DEN-002]` Every valid oracle denotes exactly one real: existence by completeness, uniqueness because the widths tend to $0$.

(dk-rule-real-den-003)=
- `[REAL-DEN-003]` Each runtime constructor and operation $\hat f$ MUST preserve denotation: $\overline{o_i\Vdash r_i}$ implies $\hat f(\bar o)\Vdash f(\bar r)$, where $f$ is the logical constant of the same name, and the result is again a valid oracle.

(dk-rule-real-den-004)=
- `[REAL-DEN-004]` Every interval returned by `approx` contains the denoted real.

(dk-rule-real-std-001)=
- `[REAL-STD-001]` Logical definitions and implementations of transcendental functions and constants (`exp`, `sin`, `cos`, `atan`, `pi`, `e`) are deferred to the Standard Library Specification; v1.0 focuses on core language completeness and self-hosting readiness for v1.1+ (resolving O8).

(dk-rule-real-den-005)=
- `[REAL-DEN-005]` No rule assumes that every real has an oracle. In particular, no kernel constant or library rule derives a computational `SeparationWitness` or `PositivityWitness` from a logical `NonZero` proof alone. Denotation is a relation from representations to values; there is no kernel function from `Real` to oracles.

Obligations `O-REAL-DEN` (uniqueness, existence) and `O-REAL-OPS` (preservation, one per operation). The logical meaning of `exp`, `sin`, `cos`, `atan`, `pi` and `e` is not yet axiomatised (Chapter `§ch:open`).

## Mathematical and Computational Certificates

(dk-rule-cert-math-001)=
- `[CERT-MATH-001]` Mathematical certificates are propositions: \texttt{NonZero\{y\} := Not<y = 0>}, \texttt{NonNeg\{y\} := Real.Le\{0, y\}}, \texttt{Positive\{y\} := And<NonNeg\{y\}, NonZero\{y\}>}. They are proved, not computed, and are erased.

(dk-rule-cert-comp-001)=
- `[CERT-COMP-001]` Computational certificates \texttt{SeparationWitness\{y\}} and \texttt{PositivityWitness\{y\}} are runtime values carrying a precision $b$ at which the approximation of $y$ excludes $0$, respectively has $lo(b)>0$. To the kernel they are opaque type families with no constructor, projection or eliminator.

(dk-rule-cert-rel-001)=
- `[CERT-REL-001]` The relationship is one-way and explicit. Two audited axioms give \texttt{separationSound : (w : SeparationWitness\{y\}) -> NonZero\{y\}} and \texttt{positivitySound : (w : PositivityWitness\{y\}) -> Positive\{y\}}. A mathematical proof never yields a witness. A witness is obtained only by the bounded searches \texttt{separate\{y, maxBits\}} and \texttt{separatePositive\{y, maxBits\}}, each returning `Result<\dots, DomainSeparationError>`.

(dk-rule-cert-op-001)=
- `[CERT-OP-001]` Logical operations take mathematical certificates and are kernel constants without runtime code: \texttt{Real.div : (x : Real, y : Real, h : NonZero\{y\}) -> Real}, `Real.sqrt` (with `NonNeg`), `Real.log` (with `Positive`). Using one in a position that is executed is `E6004`.

(dk-rule-cert-op-002)=
- `[CERT-OP-002]` Runtime operations take computational certificates: \texttt{divide\{x, y, w\}}, \texttt{squareRoot\{x, w\}}, \texttt{logarithm\{x, w\}}. Audited equations identify each with its logical counterpart applied to the certificate obtained by `[CERT-REL-001]`, so proofs can reason about executable code.

(dk-rule-cert-op-003)=
- `[CERT-OP-003]` `squareRoot` requires strict positivity because an oracle for $0$ cannot be certified non-negative by separation.
