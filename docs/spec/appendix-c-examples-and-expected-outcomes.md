# Appendix C: Examples and Expected Outcomes

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Appendices
```

These are expected outcomes, not test results. The accepting examples have been checked against the Pass-1 grammar only; no type checker or evaluator exists for them here.

## Contexts and construction (`Core
)`

```dedukt
Point := {
    x : Int64;
    y : Int64;
    normSq : Int64 := x * x + y * y;
};
{
    p : Point := Point{y := 4, x := 3};
    println{p.normSq};          // 25
}
```

## Dot product (`Core
)`

```dedukt
@pure
dot<n : Nat> : (u : Tensor<Float64, {n,}>, v : Tensor<Float64, {n,}>) -> Float64 := {
    mut acc : Float64 := 0.0;
    for (i in 0i64.until{n.toInt64{}}) {
        acc <- acc + u[i] * v[i];
    };
    return acc;
};
```

## Algebraic data and matching (`Core
)`

```dedukt
{
    enum Color := Red + Blue;
    code : (c : Color) -> Int64 := {
        when (c) { Red -> 1; other -> 0; };
    };
}
```

## Structural induction (`Proof
)`

```dedukt
{
    Zero := {};
    Succ := { pred : PeanoNat; };
    sealed PeanoNat := Zero + Succ;

    @total @decreasing{a}
    add : (a : PeanoNat, b : PeanoNat) -> PeanoNat := {
        when (a) { Zero{} -> b; Succ{k} -> Succ{add{k, b}}; };
    };

    @total @decreasing{a}
    addRightZero : forall (a : PeanoNat), add{a, Zero{}} = a := {
        when (a) {
            Zero{} -> refl;
            Succ{k} -> cong{Succ, addRightZero{k}};
        };
    };
}
```

## Programs That MUST Be Rejected

`E3003` (`Core`):

```dedukt
{
    local Secret := { v : Int64; };
    leak : () -> Secret := { Secret{1}; };
}
```

`E4040` (`Core`):

```dedukt
badMix : (r : Real, f : Float64) -> Float64 := {
    r + f;
};
```

`E6001` (`Proof`):

```dedukt
{
    BadRec := { apply : Paradox -> False; };
    sealed Paradox := BadRec;
}
```

`E2004` (`Core`):

```dedukt
{
    ambig := { 42 };
}
```

## Conformance Corpus for the Revised Rules

Each entry has an accepted and a rejected program. The files are distributed with this document. Only Pass-1 and lexical outcomes have been executed; every static outcome is an expectation, since no type checker exists. Some entries assume declarations (such as `Monoid` or `region`) that are not shown.

### X01: `[LEX-NUM-005]
`
Accepted:

```dedukt
{
    x := 1e-6;
}
```

Rejected with `E1004`:

```dedukt
{
    x := 1e;
}
```

### X02: `[LEX-IDENT-005]
, `[ELAB-JUX-001]``
Accepted:

```dedukt
{
    r := vec1 cross vec2;
}
```

Rejected with `E5007`:

```dedukt
{
    r := a a a;
}
```

### X03: `[SRC-REG-007]
, `[SRC-REG-001]``
Accepted:

```dedukt
Free prose.

{
    x := 1;
}
```

Rejected with `E1006`:

```dedukt
Prose.
{
    x := 1;
```

### X04: `[PAR-WILD-001]
`
Accepted:

```dedukt
{
    n := when (x) { _ -> 1; };
}
```

Rejected with `E2005`:

```dedukt
{
    r := _ + 1;
}
```

### X05: `[PAR-BRACE-001]
, `[PAR-DIAG-001]``
Accepted:

```dedukt
{
    a := { x; };
}
```

Rejected with `E2004`:

```dedukt
{
    a := { x };
}
```

### X06: `[PATL-TICK-001]
, `[PATL-TICK-002]`, `[PATL-TICK-003]``
Accepted:

```dedukt
{
    r := a * b `+ x - z;
}
```

Rejected with `E2000`:

```dedukt
{
    r := a `b` `c;
}
```

### X07: `[PATL-DECL-001]
, `[PATL-DECL-002]`, `[PATL-MATCH-001]`, `[PATL-TRAN-001]`, `[PATL-TRAN-002]`, `[PATL-TRAN-003]``
Accepted:

```dedukt
notation<x : Index, y : Term> partial{x, y} = ∂_{x} y;
```

Rejected with `E5010`:

```dedukt
notation twice{x} = x ⊕ x ⊕ y ⊗ x;
```

### X08: `[PATL-ACT-001]
, `[PATL-ACT-002]`, `[PATL-FIX-001]``
Accepted:

```dedukt
notation<x : Term> abs{x} = |x|;
```

Rejected with `E5008`:

```dedukt
notation<x : Term> abs{x} = |x|;
notation<x : Term> norm{x} = |x|;
{
    r := |1|;
}
```

### X09: `[NOT-INSP-001]
, `[NOT-INSP-002]``
Accepted:

```dedukt
{
    i := +??;
}
```

Rejected with `E4053`:

```dedukt
{
    println{+?};
}
```

### X10: `[DECL-MULTI-001]
, `[DECL-MULTI-002]``
Accepted:

```dedukt
{
    a, b : Int64 := compute{};
}
```

Rejected with `E4050`:

```dedukt
{
    a, b : Int64 := 1;
}
```

### X11: `[GEN-INST-001]
, `[GEN-INST-004]``
Accepted:

```dedukt
{
    id<T> : (x : T) -> T := { x; };
    y : Int64 := id{1};
}
```

Rejected with `E4060`:

```dedukt
{
    none<T> : () -> List<T> := { {,}; };
    y := none{};
}
```

### X12: `[GEN-INST-002]
`
Accepted:

```dedukt
{
    same<T> : (a : T, b : T) -> T := { a; };
    y := same{1, 2};
}
```

Rejected with `E4061`:

```dedukt
{
    same<T> : (a : T, b : T) -> T := { a; };
    y := same{1, "s"};
}
```

### X13: `[TYPE-VAR-002]
, `[TYPE-VAR-005]``
Accepted:

```dedukt
Box<out T> := {
    value : T;
};
```

Rejected with `E4063`:

```dedukt
Cell<out T> := {
    mut value : T;
};
```

### X14: `[TYPE-VAR-003]
, `[TYPE-VAR-006]``
Accepted:

```dedukt
Sink<in T> := {
    put : (x : T) -> Unit;
};
```

Rejected with `E4063`:

```dedukt
Source<in T> := {
    value : T;
};
```

### X15: `[UNIV-INF-001]
, `[UNIV-INF-002]`, `[UNIV-INF-004]``
Accepted:

```dedukt
{
    lift<u : Level, v :> u + 1> : (x : Type<u>) -> Type<v> := { x; };
}
```

Rejected with `E4070`:

```dedukt
{
    bad<u : Level, v :> u + 1, u2 :> v> : (x : Type<u2>) -> Type<u> := { x; };
}
```

### X16: `[PROP-WIT-002]
, `[PROP-WIT-006]`, `[PROP-WIT-007]`, `[PROP-WIT-008]``
Accepted:

```dedukt
{
    IntAdd : Monoid<Int64> := addition{};
    t := fold<Int64>{xs};
}
```

Rejected with `E4011`:

```dedukt
{
    A : Monoid<Int64> := addition{};
    B : Monoid<Int64> := product{};
    t := fold<Int64>{xs};
}
```

### X17: `[EFF-TYPE-001]
, `[EFF-SUB-001]`, `[EFF-INF-001]`, `[OVL-RES-007]``
Accepted:

```dedukt
@pure
twice : (f : @pure (x : Int64) -> Int64, a : Int64) -> Int64 := {
    f{f{a}};
};
```

Rejected with `E7001`:

```dedukt
@pure
shout : (x : Int64) -> Int64 := {
    println{x};
    x;
};
```

### X18: `[IND-VAR-001]
, `[IND-VAR-002]`, `[IND-VAR-003]`, `[IND-VAR-004]`, `[IND-VAR-006]``
Accepted:

```dedukt
Circle := { radius : Real; };
Square := { side : Real; };
sealed Shape := Circle + Square;
{
    c : Circle := Circle{radius := 2.0};
    s : Shape := c;
}
```

Rejected with `E4002`:

```dedukt
Circle := { radius : Real; };
Square := { side : Real; };
sealed Shape := Circle + Square;
{
    s : Shape := Circle{radius := 2.0};
    c : Circle := s;
}
```

### X19: `[CTX-INST-004]
`
Accepted:

```dedukt
{
    mk : (x : Int64, y : Int64) -> Point := Point;
}
```

Rejected with `E3011`:

```dedukt
{
    p := Point{1};
}
```

### X20: `[TYPE-LIT-002]
`
Accepted:

```dedukt
{
    r : Real := 0.1;
}
```

Rejected with `E4040`:

```dedukt
{
    r : Real := 0.1f64;
}
```

### X21: `[REAL-LOG-001]
, `[CERT-MATH-001]`, `[CERT-OP-001]`, `[CERT-OP-002]``
Accepted:

```dedukt
safe : (x : Real, y : Real, w : SeparationWitness{y}) -> Real := {
    divide{x, y, w};
};
```

Rejected with `E6004`:

```dedukt
bad : (x : Real, y : Real, h : NonZero{y}) -> Real := {
    Real.div{x, y, h};
};
```

### X22: `[NUM-REAL-008]
, `[CERT-REL-001]`, `[REAL-DEN-001]``
Accepted:

```dedukt
{
    r := separate{y, 64n};
}
```

Rejected with `E6003`:

```dedukt
axiom leak : forall (y : Real), separate{y, 64n} = separate{y, 64n};
```

### X23: `[KERN-QUOTE-002]
`
Accepted:

```dedukt
wrap : (x : Expr<Nat>) -> Expr<Nat> := {
    quote { Succ{ splice { x } } };
};
```

Rejected with `E6003`:

```dedukt
bad : (x : Nat) -> Expr<Nat> := {
    quote { Succ{x} };
};
```

### X24: `[KERN-NEST-001]
, `[KERN-NEST-002]`, `[KERN-NEST-003]`, `[KERN-NEST-004]`, `[KERN-NEST-005]``
Accepted:

```dedukt
Node := { label : Nat; children : List<Rose>; };
sealed Rose := Node;
```

Rejected with `E6001`:

```dedukt
Node := { children : Nat -> Rose -> Rose; f : Rose -> Nat; };
sealed Rose := Node;
```

### X25: `[TRAN-WHEN-001]
, `[TRAN-WHEN-002]`, `[KERN-EXCL-002]``
Accepted:

```dedukt
@total
f : (b : Bool) -> Nat := {
    when (b) { true -> 1n; false -> 0n; };
};
```

Rejected with `E4020`:

```dedukt
@total
g : (b : Bool) -> Nat := {
    when (b) { true -> 1n; };
};
```

### X26: `[TRAN-REC-001]
, `[TRAN-REC-002]`, `[TRAN-REC-003]`, `[TRAN-REC-004]``
Accepted:

```dedukt
@total @decreasing{n}
half : (n : Nat) -> Nat := {
    if (n < 2n) { 0n; } else { 1n + half{n - 2n}; };
};
```

Rejected with `E6002`:

```dedukt
@total @decreasing{n}
loopy : (n : Nat) -> Nat := {
    loopy{n + 1n};
};
```

### X27: `[CONC-TASK-001]
, `[CONC-TASK-003]`, `[CONC-EXN-003]`, `[CONC-CAN-001]``
Accepted:

```dedukt
{
    n := taskScope<Int64>{(s : TaskScope) -> Int64 := {
        t := s.spawn{(u : Unit) -> Int64 := { 1; }};
        t.await{};
    }};
}
```

Rejected with `E4030`:

```dedukt
{
    n := taskScope<Int64>{1};
}
```

### X28: `[CONC-SYNC-001]
, `[CONC-SYNC-002]`, `[CONC-SYNC-003]`, `[CONC-SHARE-001]`, `[CONC-HB-001]`, `[CONC-HB-002]``
Accepted:

```dedukt
{
    ch := channel<Int64>{8n};
    ch.send{1};
    v := ch.receive{};
    ch.close{};
}
```

Rejected with `E4030`:

```dedukt
{
    ch := channel<Int64>{8n};
    ch.send{"s"};
}
```

### X29: `[PAT-RANGE-001]
, `[PAT-RANGE-002]``
Accepted:

```dedukt
{
    r := when (x) { in region -> 1; else -> 0; };
}
```

Rejected with `E4030`:

```dedukt
{
    r := when (x) { in 3 -> 1; else -> 0; };
}
```

### X30: `[PAR-EFF-001]
`
Accepted:

```dedukt
apply : (f : @total (x : Nat) -> Nat, a : Nat) -> Nat := {
    f{a};
};
```

Rejected with `E7002`:

```dedukt
apply : (f : @total Nat, a : Nat) -> Nat := { a; };
```

### X31: `[SYM-QUOT-001]
, `[SYM-SPLICE-001]``
Accepted:

```dedukt
{
    q : Expr<Int64> := quote { 1 + 2 };
}
```

Rejected with `E4045`:

```dedukt
{
    q := splice { x };
}
```

### X32: `[MOD-PROJ-001]
, `[EXEC-END-001]`, `[SRC-FILE-001]``
Accepted:

```dedukt
Runs without main or manifest.
{
    println{"ok"};
}
```

Rejected with `E1006`:

```dedukt
Unclosed.
{
```
