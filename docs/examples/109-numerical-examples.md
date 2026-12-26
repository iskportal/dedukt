# 109. Numerical Examples

```dedukt
Deterministic Fixed-Tree Parallel Summation (Verified, Output: 5050)

{
  s : Float64 := hpcSumRangeF64{100};
  println{s};
}
```

```dedukt
// Exact Real division requires a computational SeparationWitness (E6004 otherwise)
safe : (x : Real, y : Real, w : SeparationWitness{y}) -> Real := {
  divide{x, y, w};
};
```
