# 118. Formal Verification Status (Lean 4)

The `lean/` development (Lean 4.24.0, no Mathlib, 0 custom `axiom`s) verifies:
- **Proved (`0 sorry`):** `Kernel.weakening`, `Kernel.substitution`, `Kernel.eq_preserves_typing`, and conditional consistency `KernelConsistency.consistency_of_nonempty_model`.
- **Proved (smaller model):** `CoreCalculus.type_safety`, `Elaboration.run`, `Generics.principal_unique`, `Variance.sound`, `Witness.selected_unique`, `Pattern.match_sound`, `Real.witness_sound`, `Concurrency.inv_reach`.
- **Open obligations:** Unconditional normalization-based `Kernel.consistency` (`1 sorry`), full-language checker decidability, elaboration completeness, erasure adequacy, joint `Real` model, and DRF-SC.
