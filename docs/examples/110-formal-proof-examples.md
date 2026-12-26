# 110. Formal Proof Examples

Verified with `build/dkc check --proof` (`ok: 2 theorem(s), 2 total fn(s)`):

```dedukt
{
  @total @decreasing{n}
  fact : (n : Int) -> Int := {
    if (n <= 1) { 1; } else { n * fact{n - 1}; };
  };

  @total @decreasing{n}
  ilog2 : (n : Int) -> Int := {
    if (n <= 1) { 0; } else { 1 + ilog2{n / 2}; };
  };

  theorem fact_5 : (fact{5} == 120) := refl;
  theorem log_16 : (ilog2{16} == 4) := refl;
}
```
