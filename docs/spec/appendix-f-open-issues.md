# Appendix F: Open Issues

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Appendices
```

All fifteen design questions (O1–O15) from revision 2 are now resolved and incorporated into the normative text and grammars of revision 3. Only implementation, verification, and the independent Phase 2 formal audit remain before a 1.0 release (`[CONF-REL-001]`).

## Resolved Design Decisions (Revision 3)

| ID | Resolution | Where |
| --- | --- | --- |
| O1 | Products are constructed as \texttt{Tuple\{a, b, c\}}, with \texttt{Tuple<T>\{,\}} as the object/empty form. | `§sec:multibind` |
| O2 | Closed: no quoted or escaped identifier syntax. | `§sec:identifiers` |
| O3 | \texttt{splice \{ m \}} requires `m : Expr<T>` with no implicit lifting; use explicit `lift(x)`. | `§sec:k-quote` |
| O4 | Both subscripts (\texttt{_\{...\}}) and superscripts (\texttt{^\{...\}}) always require braces. | `§sec:expr-syntax`, App. A–B |
| O5 | Zero-parameter anonymous functions \texttt{() -> T := \{ ... \}} are permitted. | `§sec:closures`, App. B |
| O6 | Notation is strictly a surface-language interface to existing typed expressions and symbolic machinery; no independent rewriting engine. | `§sec:patterns` |
| O7 | Add `effect T` as a type/kinded parameter for effect polymorphism. | `§ch:effects` |
| O8 | Logical definitions of `exp`, `sin`, `cos`, `atan`, `pi`, `e` are deferred to the Standard Library Specification; v1.0 targets self-hosting readiness. | `§sec:real-model` |
| O9 | A payload type may belong to multiple `sealed` types (one injection per pair). | `§sec:variants` |
| O10 | Runtime `ScopeClosedError` for scope escape; static concurrency safety distinguishes `Sendable` and `Sync`. | `§ch:concurrency` |
| O11 | Keep `.dk` ignored text, with mandatory warning `W1001` on code-like ignored lines. | `§ch:source-files` |
| O12 | Confirmed: "unique instantiation" means the principal solution (LUB of lower bounds). | `§sec:generic-inst` |
| O13 | Confirmed 1–5 & 7 (scope-over-specificity witnesses, universe constraints, `Sendable`/`Sync` + `spawn : () -> T`, `Real` certificates, `notation`/`Index`, no manifest/`main`). Item 6 resolved as sequential `_`-binding backtick composition. | various |
| O14 | Confirmed: `[TYPE-LIT-002]` exact decimal literals at `Real`/`Rational`. | `§ch:static` |
| O15 | Variance-lifted coercion on sealed-variant subtyping is forbidden in v1.0 (use explicit `map`). | `§sec:variants` |

## Implementation and Verification Work
- **Implemented and tested (Core + Notation + Quotation + Proof Kernel + Concurrency + Loader + API + LSP/Editors, 1,200/1,200 passing across 23 suites, 0 `tsc` errors):**
  modular one-declaration-per-file TypeScript architecture under `src/` (`diagnostics`, `ast`, `frontend`, `notation`, `semantics`, `kernel`, `concurrency`, `runtime`, `loader`, `api`, `lsp`, `cli`) with unified `npm run check` (`gen` $\to$ `tsc –noEmit` $\to$ 23 suites): Pass-1 & CLI (175/175), Core M1–M6 (302/302), Notation & Quotation M7–M11 (272/272), `DeduKt-CIC` Proof Kernel M12–M15 (216/216), Structured Concurrency M16 (62/62), Multi-File Directory-Tree Loader M17 (55/55), Shared Engine API & `.dk` $\to$ `.tex` Renderer M18 (57/57), and LSP + VS Code/Neovim/Jupyter Syntax Highlighting M19 (61/61).
- **Remaining for v1.0 & ecosystem:** interactive REPL / Jupyter kernel backend (M20), Obsidian runnable-math plugin, Standard Library Specification and implementation (separate track, including `Real` transcendentals per O8), and decentralized GitHub-native package manager (`dedukt pkg`).
- **Lean 4 verification:** `weakening`, `substitution`, and `eq_preserves_typing` are proved in `DeduKt/Kernel.lean`, and `O-KERN-CONS` is proved conditionally in `DeduKt/KernelConsistency.lean` (`consistency_of_nonempty_model`: 0 `sorry`, 0 `axiom`, assuming `Nonempty Model`); unconditional normalization-based consistency remains a post-v1.0 research obligation, alongside extending the model proofs of Appendix `§app:lean` to the full language.
- **Corpus coverage:** expand examples for remaining uncovered rules tracked in Appendix `§app:trace`.
