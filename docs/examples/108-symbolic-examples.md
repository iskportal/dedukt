# 108. Symbolic Examples

Verified against the TypeScript reference toolchain (`npm run dedukt -- check`):

```dedukt
{
  q : Expr<Int64> := quote { 1 + 2 };
}
```

```dedukt
// Composing typed quotations with splice (requires Expr<T>, no implicit lifting)
wrap : (x : Expr<Nat>) -> Expr<Nat> := {
  quote { Succ{ splice { x } } };
};
```
