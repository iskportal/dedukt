# Learn DeduKt

Welcome to the **DeduKt Guide**—a complete, progressive handbook for learning DeduKt from first principles. Every chapter builds on the previous one, explains *why* the language is designed the way it is, and uses code examples verified directly against the DeduKt v0.9.6 toolchain.

## Part I — Foundations (General-Purpose Core)

Learn DeduKt's literate file model, bindings, numeric tower, contexts, algebraic data types, closures, persistent lists, and generics.

```{toctree}
:maxdepth: 2

01-tour-and-setup
02-values-types-and-control-flow
03-contexts-and-data-modeling
04-functions-closures-and-lists
```

## Part II — Mathematical Notation & Symbolic Computation

Learn how DeduKt supports extensible mathematical notation without sacrificing static typing, and how `Expr<T>` enables typed symbolic manipulation.

```{toctree}
:maxdepth: 2

05-mathematical-notation
06-symbolic-quotation
```

## Part III — Formal Reasoning & Proof Assistance

Learn how to state propositions in `Prop`, verify theorems through the independent `DeduKt-CIC` proof kernel, prove termination, and work with exact `Real` certificates and universe polymorphism.

```{toctree}
:maxdepth: 2

07-propositions-and-proofs
08-inductives-termination-and-reals
09-properties-witnesses-and-universes
```

## Part IV — Effects, Concurrency, Native HPC & Interoperability

Learn how DeduKt tracks side effects, guarantees structured concurrency safety, compiles to native C11/OpenMP/SIMD/GPU code, exports C libraries, manages packages, and renders literate LaTeX papers.

```{toctree}
:maxdepth: 2

10-effects-and-concurrency
11-native-hpc-and-gpu
12-ffi-packages-and-publishing
```
