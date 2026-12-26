# Chapter 33: Numerical Semantics and Tensors

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Operational Semantics, Runtime, and Numerics
```

## Integer Overflow and Exact vs.\ Floating-Point Arithmetic

(dk-rule-num-int-001)=
- `[NUM-INT-001]` Arbitrary-precision `Nat` and `Int` NEVER overflow (bounded only by available memory).

(dk-rule-num-int-002)=
- `[NUM-INT-002]` Fixed-width integers (`Int32`, `Int64`, `UInt32`, `UInt64`) MUST trap with `ArithmeticOverflowError` on signed/unsigned overflow in checked arithmetic (default). Explicit wrapping operations (`wrappingAdd`, `wrappingMul`) and saturating operations (`saturatingAdd`) are provided as standard methods. Division by zero MUST throw `DivisionByZeroError`.

(dk-rule-num-flt-001)=
- `[NUM-FLT-001]` `Float32` and `Float64` MUST conform to IEEE 754-2019 binary32 and binary64 arithmetic (round-to-nearest-ties-to-even default, signed zeros `+0.0`/`-0.0`, `Inf`, `-Inf`, `NaN`).

(dk-rule-num-flt-002)=
- `[NUM-FLT-002]` IEEE 754 `NaN == NaN` evaluates to `false` under computational `==`, whereas `Float64.totalOrderEq` provides a total equivalence relation. Compilers MUST NOT reassociate floating-point additions or multiplications unless explicitly enabled by an opt-in `@fastMath` annotation.

(dk-rule-num-real-001)=
- `[NUM-REAL-001]` Implicit conversion between exact `Real` and approximate `Float32`/`Float64` is FORBIDDEN (`E4040`). Conversion requires explicit \texttt{.toFloat64\{\}} (documented rounding) or \texttt{.toExactReal\{\}} (rejecting `NaN`/`Inf`).

## Tensors, Shapes, Broadcasting, and Parallel Determinism

(dk-rule-num-ten-001)=
- `[NUM-TEN-001]` `Tensor<T, Shape>` supports both statically known dimension lists (\texttt{Tensor<Float64, \{3, 4\}>}) and dynamic dimensions (`Dyn`). Static shape mismatches in matrix multiplication or elementwise addition MUST be rejected at compile time (`E4041`); dynamic mismatches MUST throw `ShapeMismatchError` at runtime.

(dk-rule-num-ten-002)=
- `[NUM-TEN-002]` Broadcasting follows NumPy right-aligned dimension rules: trailing dimensions are compatible when equal or when one dimension is `1`.

(dk-rule-num-par-001)=
- `[NUM-PAR-001]` Parallel numeric reductions (such as `parSum`) MUST document whether they guarantee bit-identical reproducibility (via fixed-tree reduction, the default) or permit nondeterministic floating-point reduction order (opt-in via `@unorderedReduction`).
