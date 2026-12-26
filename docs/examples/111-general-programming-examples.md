# 111. General Programming Examples

Verified with `build/dkc run` (`7 / 15 / 7 / 42` and `60`):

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

  println{evalOp{Mul{6, 7}}};
}
```
