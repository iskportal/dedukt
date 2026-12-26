# Language Specification

```{dk-status} normative
:spec: Version 0.9 Draft, Revision 3.6 (25 December 2026)
This section is generated directly from the authoritative LaTeX specification (`spec/dedukt-spec-v0.9-rev3.6.tex`). Normative rule identifiers (`[RULE-ID]`) are anchored for cross-referencing across tutorials and reference pages.
```

- **Download Official PDF:** [DeduKt Language Specification v0.9 Draft rev 3.6 (147 pages)](../_static/spec/dedukt-spec-v0.9-rev3.6.pdf)
- **Conformance Profiles:** {dk-profile}`Core` ⊂ {dk-profile}`Notation` ⊂ {dk-profile}`Proof`
- **Indexed Normative Chapters & Appendices:** 42 documents, 369 anchored rule definitions.

## Language Foundations

```{toctree}
:maxdepth: 1

ch01-introduction-and-language-philosophy
ch02-lexical-structure
ch03-source-files
```

## Programs, Declarations, and Modules

```{toctree}
:maxdepth: 1

ch04-surface-grammar-and-syntax
ch05-declarations-scope-and-visibility
ch06-modules-packages-and-imports
ch07-program-execution-and-entry-points
```

## Contexts and Object Model

```{toctree}
:maxdepth: 1

ch08-contexts
```

## Type System

```{toctree}
:maxdepth: 1

ch09-core-type-system-and-bidirectional-typin
ch10-universes-and-dependent-types
ch11-definitional-equality-and-conversion
ch12-generics-and-polymorphism
ch13-built-in-and-standard-core-types
ch14-properties-and-witnesses
```

## Expressions, Functions, and Control Flow

```{toctree}
:maxdepth: 1

ch15-expressions-and-evaluation-order
ch16-expression-blocks-control-flow-and-defin
ch17-functions-currying-and-closures
ch18-overload-resolution-and-extension-functi
ch19-static-semantics-of-core-constructs
```

## Mathematical Notation and Elaboration

```{toctree}
:maxdepth: 1

ch20-mathematical-notation-model
ch21-normative-type-directed-elaboration-algo
```

## Logic, Proofs, and Symbolic Computation

```{toctree}
:maxdepth: 1

ch22-propositions-and-propositional-equality
ch23-proof-terms-verification-kernel-and-axio
ch24-the-kernel-calculus-dedukt-cic
ch25-inductive-types-and-pattern-matching
ch26-termination-and-totality-checking
ch27-symbolic-computation-and-quotation
ch28-compile-time-evaluation
```

## Operational Semantics, Runtime, and Numerics

```{toctree}
:maxdepth: 1

ch29-formal-operational-semantics
ch30-effects-purity-and-controlled-mutation
ch31-memory-model-exceptions-and-lazy-evaluat
ch32-structured-concurrency
ch33-numerical-semantics-and-tensors
```

## Interfaces, Diagnostics, and Conformance

```{toctree}
:maxdepth: 1

ch34-compiler-runtime-and-ffi-interface-contr
ch35-standard-library-core-and-diagnostics
ch36-conformance-and-formal-metatheory
```

## Appendices

```{toctree}
:maxdepth: 1

appendix-a-antlr4-lexer-grammar-texttt-deduktlexer-
appendix-b-antlr4-parser-grammar-texttt-deduktparse
appendix-c-examples-and-expected-outcomes
appendix-d-lean-4-verification-register
appendix-e-traceability
appendix-f-open-issues
```
