# 106. Basic Examples

Verified with `build/dkc run`:

```dedukt
Hello World (Literate .dk)

{
  greeting : String := "Hello, DeduKt";
  println{greeting};
}
```

```dedukt
Summation Loop (Output: 55)

{
  mut acc : Int := 0;
  mut i : Int := 1;
  while (i <= 10) {
    acc <- acc + i;
    i <- i + 1;
  };
  println{acc};
}
```
