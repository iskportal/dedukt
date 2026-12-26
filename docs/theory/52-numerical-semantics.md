# 52. Numerical Semantics

```{dk-status} normative
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (Exact Literals, IEEE 754, Deterministic Parallel Reduction)
:spec: Chapters 13, 33
```

## 52.1 Four Distinct Arithmetic Models

DeduKt separates four arithmetic domains so precision loss and overflow are always explicit (Specification Chapters 13 & 33):

1. **Mathematical Integers (`Nat`, `Int`):** Exact unbounded integers.
2. **Fixed-Width Machine Integers (`Int8`–`Int64`, `UInt8`–`UInt64`):** Two's-complement hardware integers with explicit overflow semantics (`ArithmeticOverflowError` on checked narrowing conversions like `Nat.toInt64`).
3. **Exact Rationals and Reals (`Rational`, `Real`):** Unsuffixed decimal literals (`0.1`, `1e-6`) checked against `Rational` or `Real` denote exact rational numbers ({dk-rule}`TYPE-LIT-002`). Implicit mixing of `Real` with `Float32`/`Float64` is forbidden ({dk-diag}`E4040`).
4. **IEEE 754 Binary Floating-Point (`Float32`, `Float64`):** Round-to-nearest-even hardware arithmetic for high-throughput numerical computing.

## 52.2 Constructive Real Certificates

Because equality on arbitrary computable real numbers is **undecidable** ($x =_{\mathbb{R}} 0$ cannot be decided in finite time for arbitrary Cauchy sequences), DeduKt rejects undecidable runtime comparisons on `Real` ({dk-diag}`E4042`) and separates logical non-zero proofs from computational separation bounds ({dk-rule}`REAL-DEN-005`):

$$\mathsf{SeparationWitness}(y) \implies \mathsf{NonZero}(y) \qquad\text{but}\qquad \mathsf{NonZero}(y) \not\implies \mathsf{SeparationWitness}(y)$$

A `SeparationWitness{y}` packages a concrete rational $\varepsilon > 0$ witnessing $|y| \ge \varepsilon$, allowing division $x / y$ to compute arbitrary-precision approximations constructively. The soundness of this implication is formally proved over an abstract carrier in `lean/DeduKt/Real.lean` (`Real.witness_sound`).

## 52.3 Tensor Shape Algebra and Broadcasting

`Tensor<T, Shape>` indexes arrays by compile-time dimension tuples (Specification Chapter 33). Shape compatibility for matrix multiplication, contraction, and NumPy-style broadcasting is checked statically against the shape parameters; incompatible shapes fail at compile time with {dk-diag}`E4041`.

## 52.4 Deterministic Parallel Reduction (`[NUM-PAR-001]`)

IEEE 754 floating-point addition is **not associative**:

$$(a \oplus b) \oplus c \neq a \oplus (b \oplus c)$$

Consequently, dynamic work-stealing parallel reductions produce non-deterministic, run-to-run varying outputs depending on thread scheduling. DeduKt requires parallel reductions (`[NUM-PAR-001]`, implemented in `dedukt.hpc.sumRangeF64`) to follow a **fixed balanced binary reduction tree** independent of worker count, guaranteeing bit-for-bit identical results across single-threaded, OpenMP multi-threaded, and interpreted executions.
