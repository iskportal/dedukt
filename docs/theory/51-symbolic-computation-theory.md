# 51. Symbolic Computation Theory

```{dk-status} normative
:profile: Proof
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS Reference Toolchain)
:spec: Chapters 24, 27, 28
```

## 51.1 Typed Object-Level Syntax (`Expr<T>`)

Classical computer algebra systems represent symbolic formulas as untyped S-expressions (`Expr`). DeduKt instead uses **typed multi-stage quotation** (inspired by MetaML / MetaOCaml and Lean's `Q(α)`): an expression of type `Expr<T>` is a first-class, opaque syntactic representation of a well-typed DeduKt term of type `T`.

Typing rules for quotation and splicing (with staging depth $d \ge 0$):

$$\frac{\Gamma \vdash_{d+1} e : T}{\Gamma \vdash_d \mathsf{quote}\,\{e\} : \mathsf{Expr}\langle T \rangle}\;\text{[T-Quote]} \qquad \frac{\Gamma \vdash_d m : \mathsf{Expr}\langle T \rangle}{\Gamma \vdash_{d+1} \mathsf{splice}\,\{m\} : T}\;\text{[T-Splice]}$$

Splicing at depth $d = 0$ (outside any `quote`) is ill-typed and emits {dk-diag}`E4045`.

## 51.2 Explicit Lifting and Cross-Stage Persistence

When a stage-$0$ runtime value $x : T$ is needed inside a stage-$1$ quotation, DeduKt forbids implicit cross-stage persistence inside `splice`:

- `splice { x }` where `x : Int64` is rejected with {dk-diag}`E4002`.
- Instead, the programmer writes `splice { lift{x} }`, where `lift : (x : T) -> Expr<T>` serializes a liftable value into its literal syntax representation.

This makes staging boundaries completely transparent: a reader can always tell whether a variable is evaluated at meta-time (`lift{x}`) or bound at object-time.

## 51.3 Hygiene and Kernel Capture Boundaries

In `DeduKt-CIC` (`Proof` profile), `quote` expressions are governed by `[KERN-QUOTE-002]`:
- Bound variables inside `quote` are lexically scoped and α-renamed hygienically during `splice`, preventing accidental variable capture.
- Capturing an unliftable or impure runtime binding across a kernel quotation boundary is rejected with {dk-diag}`E6003`.

## 51.4 Compile-Time Evaluation and Staging Boundaries

Compile-time evaluation (Specification Chapter 28) executes pure, terminating expressions during compilation to compute type-level indices (such as tensor shapes), static lookup tables, or symbolic simplifications. Compile-time metadata cannot escape into runtime execution without explicit lifting ({dk-diag}`E4053`).
