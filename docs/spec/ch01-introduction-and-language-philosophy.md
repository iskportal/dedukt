# Chapter 1: Introduction and Language Philosophy

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Language Foundations
```

## Purpose and Scope

DeduKt is a statically typed, context-oriented programming and formal-reasoning language designed to unify five domains within a single coherent semantic core:
- **Mathematical and symbolic computation:** representation, transformation, and algebraic simplification of exact symbolic expressions alongside domain-specific mathematical notation.
- **Numerical computation:** IEEE 754 floating-point arithmetic, statically and dynamically shaped tensors, and deterministic parallel numeric kernels.
- **Data analysis:** compositional pipelines over typed collections, tables, and statistical summaries using uniform extension-method syntax.
- **General-purpose programming:** modular software engineering with explicit mutation boundaries, structured control flow, exception handling, and predictable evaluation order.
- **Formal reasoning and proof assistance:** propositions, machine-checked proof terms, inductive definitions, termination checking, and a small trusted verification kernel.

DeduKt draws pragmatic ergonomic inspiration from Kotlin—in particular, its emphasis on concise declarations, strong static typing, member-and-extension resolution, and readable control flow—while replacing Kotlin's class/object/interface triad with a single foundational abstraction: the *context*.

### Scope of This Document and Status

This document defines the language and the essential `dedukt.core` surface. Target ABIs, memory layouts, code generation and the full library API are outside its scope.

The `Core` profile is the firm target of this draft. The `Notation` and `Proof` profiles are *provisional*: their rules describe the intended design and MAY change. No type checker or evaluator exists for this draft. A Lean 4 development checks proofs for some small models of its rules; Appendix `§app:lean` states exactly which. Chapter `§ch:open` lists what remains open.

### Three Fundamental Distinctions

Every normative rule in this specification preserves three architectural boundaries:
- **Language semantics versus implementation strategy.** This specification defines what a DeduKt program means—its static well-typedness, canonical elaborated form, and observable runtime or proof-checking outcomes. It does *not* mandate whether a conforming implementation compiles to LLVM, bytecode, or native machine code, nor whether elaboration uses a chart parser, Pratt parser, or Earley recognizer, provided observable behavior matches the normative rules.
- **Mathematical properties versus computational capabilities.** An algebraic law such as associativity (`:: Associative`) is a mathematical proposition witnessed by a proof term. It is *not* equivalent to a syntactic grouping capability (`Fixity.Left` or `Fixity.Right`) or a runtime optimization. Grouping is governed exclusively by notation declarations (Chapter `§ch:notation-model`); algebraic rewriting requires an explicit proof or rewriting pass (Chapter `§ch:symbolic`).
- **Propositions, proof terms, and proof verification.** Representing a proposition (a type in universe `Prop`), constructing a proof term (an inhabitant of that proposition), and verifying that a proof term is valid (kernel type-checking under totality and strict positivity) are three distinct operations governed by Chapters `§ch:propositions`–`§ch:termination`.

## Design Principles

Future revisions of DeduKt MUST preserve the following seven principles:
- **Contexts as the universal structural abstraction.** Records, modules, namespaces, type classes, algebraic structures, and data schemas are all instances or types of contexts.
- **Types as descriptions of mathematical and computational structures.** Types classify both runtime values and logical propositions within a stratified universe hierarchy.
- **Properties and witnesses for structural capabilities.** Capabilities and mathematical laws are expressed via property constraints (`::`) and satisfied by explicit or resolved witnesses.
- **Notation as context-dependent mathematical surface syntax.** Operators, scripts, circumfix delimiters, and juxtaposition are declared in contexts and resolved deterministically by type-directed elaboration.
- **Exact symbolic and approximate numerical computation as distinct, complementary domains.** Exact mathematical real numbers (`Real`) and symbolic trees (`Expr<T>`) are never silently conflated with finite-precision floating-point values (`Float32`, `Float64`).
- **Extensibility without ambiguity.** User-defined syntax and witnesses MUST never introduce silent ambiguity; any unresolvable ambiguity is a compile-time error.
- **Implementation-independent formal semantics.** Static typing, definitional equality, elaboration, and dynamic evaluation are specified via formal judgments independent of backend architecture.

## Normative Terminology

The terms in Table `§tab:terminology` carry fixed normative meanings throughout this specification.

| \begin{table}[htbp]      **Term** | **Normative Meaning** |
| --- | --- |
| Context | A DeduKt construct defining an ordered scope of declarations, bindings, and structural relationships. |
| Context type | The type describing the public signature, members, and constraints of a context instance. |
| Context instance | A constructed runtime or compile-time value inhabiting a context type. |
| Statement | A syntactic unit terminated by `;` that declares, binds, mutates, controls flow, or evaluates an expression. |
| Expression | A syntactic construct that elaborates to a canonical term with a static type and evaluates to a value (or diverges/throws). |
| Property | A structural or mathematical requirement expressed as a context type and attached via `::`. |
| Witness | A concrete context instance (including proof fields, if any) establishing that a subject satisfies a property. |
| Notation | A declaration in a context governing the surface syntax, fixity, precedence, and elaboration of operators or delimiters. |
| Elaboration | The deterministic static translation of Pass-1 surface syntax into canonical, explicitly typed core expressions. |
| Canonical expression | An expression in the core calculus whose calls, types, witnesses, and grouping are completely explicit. |
| Evaluation | The operational execution or symbolic reduction of a canonical expression. |
| Proof term | A terminating, pure value accepted by the trusted proof kernel as evidence of a proposition in `Prop`. |
| \end{table} |  |

## Normative Language and Rule Identifiers

The key words **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** in this document are to be interpreted as described in RFC 2119:
- **MUST** / **MUST NOT**: an absolute requirement or prohibition of the specification. Violating such a rule renders an implementation non-conforming or a program ill-formed.
- **SHOULD** / **SHOULD NOT**: a strong recommendation; deviations are permitted only for compelling technical reasons and MUST be documented.
- **MAY**: a genuinely optional feature or permitted behavior.
- **Implementation-defined**: behavior that varies across conforming implementations, where each implementation MUST choose a consistent behavior and document it.
- **Unspecified**: behavior where this specification permits a bounded set of outcomes and an implementation is not required to document which outcome occurs.
- **Undefined behavior**: behavior for which this specification imposes no requirements. Safe DeduKt code (outside unsafe FFI) MUST NOT exhibit undefined behavior.

Every normative requirement carries a stable rule identifier of the form `[AREA-TOPIC-NNN]` (for example, `[LEX-IDENT-001]` or `[ELAB-AMB-001]`). Rule identifiers are permanent across minor versions and are used by conformance test suites and compiler diagnostics.

## Language Versions and Compatibility

DeduKt uses semantic versioning of the form `MAJOR.MINOR.PATCH` (this document is the 0.9 draft towards DeduKt `1.0.0`):

(dk-rule-ver-comp-001)=
- `[VER-COMP-001]` A conforming compiler for version `1.y` MUST accept all valid programs of version `1.x` ($x \le y$) under the same conformance profile with identical observable semantics, unless a construct was previously marked deprecated and removed under an explicit edition switch.

(dk-rule-ver-comp-002)=
- `[VER-COMP-002]` A source file MAY declare a target language edition (e.g., `edition := "1.0";`). Implementations MUST reject source files targeting a newer unsupported `MAJOR` version. There is no package manifest (`[MOD-PROJ-001]`).

(dk-rule-ver-comp-003)=
- `[VER-COMP-003]` Standard library symbols marked `@deprecated` MUST remain available for at least one full `MINOR` release cycle and emit a non-fatal diagnostic warning on use.

## Language Profiles

DeduKt defines three nested conformance profiles (Table `§tab:profiles`). Profiles represent progressive capability tiers of a single language, not separate dialects.

| \begin{table}[htbp]      **Profile** | **Includes** | **Normative Capabilities** |
| --- | --- | --- |
| `Core` | Base | Lexical/Pass-1 grammar, contexts, modules, bidirectional types, generics, functions, blocks, overload resolution, effects, operational semantics, numeric types, standard core. |
| `Notation` | `Core` | Extensible `Notation` declarations, custom operators, circumfix delimiters, juxtaposition, scripts, precedence partial orders, Pass-2 type-directed elaboration, inspection (`?`/`??`). |
| `Proof` | `Core` + `Notation` | `Prop` universe, dependent $\Pi$/$\Sigma$ types, definitional equality, inductive types, strict positivity, `@total`/`@decreasing` termination checking, proof kernel, `Expr<T>` quotation. |
| \end{table} |  |  |

(dk-rule-prof-conf-001)=
- `[PROF-CONF-001]` A compiler claiming conformance to a profile MUST implement every **MUST** requirement in all chapters belonging to that profile and MUST diagnose unsupported constructs from higher profiles with a clear profile-mismatch error (`E0001`).

(dk-rule-prof-conf-003)=
- `[PROF-CONF-003]` A `Core` implementation MUST resolve the built-in operators of Section `§sec:core-ops`; it does not need user-defined notation.

(dk-rule-prof-conf-002)=
- `[PROF-CONF-002]` A program that is well-formed in `Core` MUST have the same static types, the same overload and witness choices and the same dynamic semantics under `Notation` and `Proof`. Higher profiles only add declarations, syntax and proposition-level judgements; they MUST NOT change the meaning of a type or operation that `Core` already has.

(dk-rule-core-eq-001)=
- `[CORE-EQ-001]` **Behavior of `=` outside `Proof`:** The token `=` is strictly reserved across *all* profiles and MUST NOT be overloaded as a user operator or used for assignment. Appearing in an expression or type under `Core` or `Notation` (where `Prop` is unavailable) MUST fail with profile-mismatch error `E0001`, directing the author to `==` (computational equality) or `:=` (binding).
