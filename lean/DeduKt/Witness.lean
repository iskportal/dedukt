/-! Tiered witness search, [PROP-TIER-*]. `more w v` means w is strictly more specific than v. -/
namespace DeduKt.Witness

variable {W : Type} (applicable : W → Bool) (more : W → W → Prop)

/-- The first tier with an applicable candidate, restricted to applicable candidates. -/
def firstTier : List (List W) → List W
  | [] => []
  | t :: rest => if (t.filter applicable).isEmpty then firstTier rest else t.filter applicable

def Selected (tiers : List (List W)) (w : W) : Prop :=
  w ∈ firstTier applicable tiers ∧ ∀ v ∈ firstTier applicable tiers, v ≠ w → more w v

/-- With an asymmetric specificity order, at most one witness is selected. -/
theorem selected_unique (asymm : ∀ a b, more a b → ¬ more b a) {tiers w v}
    (hw : Selected applicable more tiers w) (hv : Selected applicable more tiers v) : w = v := by
  apply Classical.byContradiction
  intro ne
  exact asymm w v (hw.2 v hv.1 (Ne.symm ne)) (hv.2 w hw.1 ne)

/-- Lower tiers cannot change the result once a tier has an applicable candidate. -/
theorem lower_tiers_ignored {t : List W} (h : t.filter applicable ≠ []) (rest rest' : List (List W)) :
    firstTier applicable (t :: rest) = firstTier applicable (t :: rest') := by
  cases hf : t.filter applicable with
  | nil => exact absurd hf h
  | cons _ _ => simp [firstTier, hf]

end DeduKt.Witness
