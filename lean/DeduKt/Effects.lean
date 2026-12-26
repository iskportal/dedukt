/-! Effect contracts, [FUNC-EFF-*]. An effect set records what a function MAY do. All proved. -/
namespace DeduKt.Effects

structure Eff where
  side : Bool   -- observable side effect
  div  : Bool   -- may diverge
  exn  : Bool   -- may let a Throwable escape
  deriving DecidableEq

def Sub (a b : Eff) : Prop :=
  (a.side = true → b.side = true) ∧ (a.div = true → b.div = true) ∧ (a.exn = true → b.exn = true)

def union (a b : Eff) : Eff := ⟨a.side || b.side, a.div || b.div, a.exn || b.exn⟩
def Pure (e : Eff) : Prop := e.side = false
def Total (e : Eff) : Prop := e.side = false ∧ e.div = false ∧ e.exn = false

theorem sub_refl (a : Eff) : Sub a a := ⟨id, id, id⟩
theorem sub_trans {a b c} (h : Sub a b) (k : Sub b c) : Sub a c :=
  ⟨k.1 ∘ h.1, k.2.1 ∘ h.2.1, k.2.2 ∘ h.2.2⟩
theorem total_pure {e} (h : Total e) : Pure e := h.1
theorem pure_not_total : ∃ e, Pure e ∧ ¬ Total e :=
  ⟨⟨false, true, false⟩, rfl, fun h => by cases h.2.1⟩
theorem sub_pure {a b} (h : Sub a b) (p : Pure b) : Pure a := by
  unfold Pure at *
  cases ha : a.side
  · rfl
  · rw [h.1 ha] at p; exact p

end DeduKt.Effects
