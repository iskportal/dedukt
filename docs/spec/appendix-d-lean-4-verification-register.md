# Appendix D: Lean 4 Verification Register

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Appendices
```

The development is the `DeduKt` Lean 4.24.0 project distributed with this document (no Mathlib). "Proved (model)" means a checked proof about a smaller model, not about the full language. No obligation is verified for the full language. An interface or statement is a formalization of the form of the property only; instantiating it with DeduKt is part of the obligation.

| ID | Property | Lean (namespace `DeduKt`) | Status |
| --- | --- | --- | --- |
| O-CORE-SAFE | weakening, substitution, preservation, progress, type safety | `CoreCalculus.type_safety; Obligations.Machine.Safe` | proved (model): unit, functions, pairs; full language stated |
| O-KERN-WEAK/SUBST/SR | kernel weakening, substitution, subject reduction | `Kernel.weakening, .substitution, .eq_preserves_typing` | proved with `WfCtx` (0 `sorry`, 0 `axiom`) |
| O-KERN-CONS | consistency (relative to `Nonempty Model`) | `KernelConsistency.consistency_of_nonempty_model` | proved conditionally (0 `sorry`, 0 `axiom`) |
| O-KERN-DEC | decidability and checker soundness | `Kernel.Checker` | stated; no instance |
| O-ELIM-NESTED | nested eliminators | `Obligations.KernelCalculus; Inductive.Rose.elim (instance in Lean)` | stated; instance only |
| O-TRAN | translation of `when` and recursion | `Obligations.Translation.Correct; Inductive.wfFix` | interface; not proved |
| O-VARIANT | variant translation | `Inductive.inj_circle_injective, inj_disjoint, shape_cases` | proved (model): one example type |
| O-ELAB-TERM | elaboration termination, uniqueness gate | `Elaboration.run, gate_ok` | proved (model): abstract system |
| O-ELAB-CORRECT | elaboration correctness and determinism | `Obligations.Elaboration.Sound, .Complete` | interface; not proved |
| O-ERASE | erasure adequacy | `Obligations.Erasure.Adequate` | interface; not proved |
| O-GEN | generic inference | `Generics.principal_unique; Obligations.Inference.Correct` | uniqueness proved (model); soundness stated |
| O-VAR | variance soundness | `Variance.sound` | proved (model) |
| O-WIT | witness selection | `Witness.selected_unique, lower_tiers_ignored` | proved (model); premises not modelled |
| O-UNIV | constraint solving | `Universe.Solver, strict_cycle` | stated; no solver |
| O-EFF | effect order and soundness | `Effects.sub_trans, total_pure; Obligations.EffectSemantics.Sound` | order proved; soundness stated |
| O-PAT | matching soundness | `Pattern.match_sound` | proved (model): no typed constraints |
| O-NOTATION | notation preserves type and meaning | `Obligations.Notation.Faithful` | interface; not proved |
| O-REAL-DEN | denotation existence and uniqueness | `Real.denotes_unique; Obligations.OracleExistence.Total` | uniqueness proved (abstract carrier); existence stated |
| O-REAL-OPS | operations preserve denotation | `Real.Preserves` | stated |
| O-CERT | computational implies mathematical certificate | `Real.witness_sound` | proved (abstract carrier) |
| O-REAL-MODEL | joint consistency of Real axioms | `Obligations.RealModel` | interface; no model |
| O-CONC-SCOPE | task scope invariant | `Concurrency.inv_reach` | proved (model): spawn and finish only |
| O-CONC-DRF | DRF-SC | `Obligations.Memory.DRFSC` | interface; not proved |
