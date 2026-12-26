# 7. Propositions, Equality, and the `DeduKt-CIC` Kernel

```{dk-status} implemented
:profile: Proof
:spec: Chapters 22–24
Independent proof kernel verification (`--proof`) is supported in both `dkc check --proof` and `npm run dedukt -- check --proof`.
```

DeduKt's proof assistant is not a separate DSL bolted onto the side of a programming language. You verify properties **about the exact functions you compile and run**, using an independent trusted kernel (`DeduKt-CIC`, Specification Chapter 24).

## `Prop` vs. `Bool`, and `=` vs. `==`

The single most important distinction in formal verification is the separation between **runtime computation** and **logical truth** (Specification Chapter 22):

- **`Bool` (`true`, `false`)** is a computational data type. `a == b` computes a boolean at runtime and can be branched on with `if`.
- **`Prop`** is the proof-irrelevant universe of mathematical propositions. `a = b` (`Eq<T, a, b> : Prop`) is the proposition that `a` and `b` are equal; a value of type `a = b` is a **proof** of that fact.
- **Proof Irrelevance:** Any two proofs of the same proposition `P : Prop` are definitionally equal, and proofs cannot influence runtime control flow.

## Checking Your First Theorems with `--proof`

Save the following program as `proof_check.dk`:

```dedukt
{
  @total
  inc : (n : Int) -> Int := { n + 1; };

  theorem inc_41 : (inc{41} == 42) := refl;
  theorem arith_id : (2 * 21 == 42) := refl;
}
```

Run the independent proof kernel:

```bash
$ build/dkc check --proof proof_check.dk
dkc check --proof: ok (2 theorem(s), 0 inductive(s), 0 axiom(s), 1 total fn(s))
```

### How `refl` Works (Definitional Equality)

When the kernel checks `theorem inc_41 : (inc{41} == 42) := refl;`, it does **not** run your program as an untrusted binary. Instead, the `DeduKt-CIC` kernel reduces both sides using its trusted definitional equality rules ($\beta$-reduction of applications, $\delta$-unfolding of `@total` definitions, and $\iota$-reduction of pattern matches, Specification Chapter 11):

$$\mathsf{inc}(41) \xrightarrow{\delta} (n \mapsto n + 1)(41) \xrightarrow{\beta} 41 + 1 \longrightarrow 42$$

Because both sides reduce to the identical normal form, `refl` (reflexivity) proves the theorem. If the two sides do not reduce to the same normal form, the kernel rejects the proof with {dk-diag}`E6005`.

## Zero-Cost Proof Erasure

A crucial guarantee of DeduKt is **proof erasure** (Specification Chapter 23):

- When you run `dkc run proof_check.dk` or compile a native binary with `dkc build`, every `theorem` and `axiom` declaration is completely erased after verification.
- Your production binary executes native C11/SIMD/GPU machine code with **zero runtime overhead** from proofs.

## Axioms and Auditability

If a mathematical development assumes an unproved postulate (`axiom ax1 : Int;`), the kernel tracks it explicitly and reports the exact axiom count in its verification summary (`1 axiom(s)`) so reviewers can audit every assumption in a project.

## What's Next

For a proof kernel to remain logically sound—so you cannot prove `False`—it must reject non-positive data types, infinite recursion, and impure side effects inside proofs. [Chapter 8: Inductive Types, Totality, and Exact `Real` Certificates](08-inductives-termination-and-reals) shows how those checks work in practice.
