# DeduKt Documentation

Welcome to the official technical knowledge system for **DeduKt** (v0.9.6 · Specification v0.9 Draft, Revision 3.6).

DeduKt unifies **symbolic computation**, **numerical & native HPC programming**, **data analysis**, **general-purpose software engineering**, and **formal reasoning & proof assistance** in a single coherent language. This documentation serves four audiences—learners, application and scientific programmers, mathematicians, and language researchers—without conflating tutorials, guides, theory, and normative rules.

## Documentation Architecture

| # | Section | Purpose |
| :--- | :--- | :--- |
| **01** | **[Learn](learn/index)** | Progressive curriculum from first `.dk` program to symbolic math, formal proofs, and advanced type programming |
| **02** | **[Language Guide](guide/index)** | Systematic conceptual and semantic explanation of every subsystem of DeduKt |
| **03** | **[Language Reference](reference/index)** | Precise construct-by-construct lookup for syntax, typing, semantics, and restrictions |
| **04** | **[Standard Library](stdlib/index)** | Authoritative APIs for `dedukt.core`, `dedukt.sys`, `dedukt.io`, `dedukt.hpc`, `dedukt.gpu`, and planned scientific libraries |
| **05** | **[Toolchain & Implementation](toolchain/index)** | Compiler pipeline, CLI, LSP, editor integrations, public API, and full compiler/runtime/self-hosting internals |
| **06** | **[Theory](theory/index)** | Rigorous mathematical foundations: type theory, `DeduKt-CIC`, operational semantics, notation theory, symbolic staging, and numerical semantics |
| **07** | **[Specification](spec/index)** | Normative 36-chapter + 6-appendix Language Specification (`v0.9 Draft rev 3.6`) with 369 anchored `[RULE-ID]` definitions and 147-page PDF |
| **08** | **[Examples](examples/index)** | Verified programs across core, math, symbolic, numerical, proof, scientific, and C-interop workflows |
| **09** | **[Conformance](conformance/index)** | Diagnostic catalog (`E0001–E8007`, `W1001–W3002`), conformance corpus (`X01–X32`), and Lean 4 formal verification status |
| **10** | **[Contributing & Appendices](contributing/index)** | Governance, compiler/stdlib/Lean/docs contribution guides, release policy, and [Appendices A–Q](appendices/index) |

## Feature Status Discipline

Every page tracks **specification status** and **implementation status** independently so you never confuse a planned library, a normatively specified construct, and a currently executable feature:

- **Normative** — Defined in the DeduKt Language Specification (`v0.9 Draft rev 3.6`).
- **Implemented** — Verified in DeduKt v0.9.6 (noting TypeScript reference vs. self-hosted native `dkc` parity where they differ).
- **Experimental** — Implemented in v0.9.6 (`dedukt build`, `dedukt pkg`, `dedukt.sys/io/hpc/gpu`) ahead of formal standardization.
- **Specified · Unimplemented** — Normatively specified and parsed by Pass 1, but not yet lowered by the current frontend.
- **Planned** — Scheduled for future releases (e.g., Standard Library Specification math/data modules, Python/Fortran bindings).

```{toctree}
:hidden:
:maxdepth: 2

learn/index
guide/index
reference/index
stdlib/index
toolchain/index
implementation/index
theory/index
spec/index
examples/index
conformance/index
contributing/index
appendices/index
```
