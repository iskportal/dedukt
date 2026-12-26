# Chapter 36: Conformance and Formal Metatheory

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Interfaces, Diagnostics, and Conformance
```

## Conformance Claims

An implementation claiming conformance to this draft MUST declare its supported profile (`Core`, `Notation`, or `Proof`), document all *implementation-defined* choices (such as default reduction fuel, target integer word size for FFI, and memory reclamation strategy), and state which of the examples in Appendix `§app:examples` it passes.

## Status Classes

(dk-rule-conf-status-001)=
- `[CONF-STATUS-001]` Every claim about a feature MUST use one of: *specified* (rules are written here), *implemented* (code exists), *tested* (a reproducible test exercises it), *formally verified* (a complete Lean 4 proof of the stated property exists and is checked). Each class is independent; "specified" does not imply complete. A proof about a model or fragment verifies only that model or fragment.

(dk-rule-conf-ver-001)=
- `[CONF-VER-001]` Every formal verification obligation MUST have a Lean 4 formalization. No informal argument or proof in another system replaces it, and no obligation is waived by staging.

| Area | Specified | Implemented | Tested | Verified |
| --- | --- | --- | --- | --- |
| Lexing, lexical diagnostics | yes | grammar & classifier (`src/frontend`) | 90/90 (`test.ts`) | no |
| Pass-1 parsing | yes | ANTLR4 (`spec/*.g4`) | 64/64 (`corpus`) | no |
| Ignored-text rules | yes (`W1001`) | scanner (`src/frontend`) | 13/13 (`source`) | no |
| Canonical AST mapping | yes | Core + Surface (`src/ast`, `frontend`) | 122/122 (`m1`, `m7`) | no |
| Elaboration (Core, backticks, patterns) | yes | `src/notation` | 97/97 (`m2`, `m9`) | no |
| Name resolution, multi-file loader | yes (`O13.7`) | `src/semantics`, `src/loader` | 99/99 (`m3`, `m17`) | no |
| Static semantics, generics, effects, universes | yes | `src/semantics` | 84/84 (`m4`, `m5`) | model fragments |
| Notation, `quote`/`splice`, `op?` | yes (surface) | `src/notation`, `runtime` | 272/272 (`m7`–`m11`) | matching soundness |
| Kernel calculus, translations (`–proof`) | yes | `src/kernel` (M12–M15) | 216/216 (`m12`–`m15`) | relative (`Nonempty Model`; 0 `sorry`) |
| Structured concurrency runtime | yes | `src/concurrency` (M16) | 62/62 (`m16`) | scope invariant (model) |
| Operational semantics, CLI, API, `.tex` | yes | `src/runtime`, `cli`, `api` | 148/148 (`corpus`, `cli`, `m18`) | no |
| LSP & editor syntax (VS Code, Neovim, Jupyter) | yes | `src/lsp`, `editors/` | 61/61 (`m19`) | no |
| Standard Library (`dedukt.core`) | separate spec | Core primitives only | via M4–M6 | no |

(dk-rule-conf-rel-001)=
- `[CONF-REL-001]` No release may be labelled 1.0 while any profile is provisional or any blocker in Chapter `§ch:open` is unresolved.

## Required Metatheoretic Properties

The obligations and their state are listed in Appendix `§app:lean`. Decidability obligations MUST be met by computable Lean definitions, not by classical existence statements. Relative consistency MUST cover $\Sigma$-types, nested inductives, quotation and the `Real` axioms. None of the obligations concerning the full language is proved.
