/-! Universe constraints, [TYPE-LVL-*]: `lhs + k ≤ rhs` over level variables. -/
namespace DeduKt.Universe

structure Constraint where
  lhs : Nat
  k : Nat
  rhs : Nat

def Sat (v : Nat → Nat) (cs : List Constraint) : Prop := ∀ c ∈ cs, v c.lhs + c.k ≤ v c.rhs
def Satisfiable (cs : List Constraint) : Prop := ∃ v, Sat v cs

/-- A strict self-constraint is inconsistent. -/
theorem strict_self (x k : Nat) : ¬ Satisfiable [⟨x, k + 1, x⟩] := by
  intro ⟨v, h⟩
  have := h ⟨x, k + 1, x⟩ (by simp)
  simp at this; omega

/-- A strict two-cycle is inconsistent. -/
theorem strict_cycle (x y : Nat) : ¬ Satisfiable [⟨x, 1, y⟩, ⟨y, 0, x⟩] := by
  intro ⟨v, h⟩
  have h1 := h ⟨x, 1, y⟩ (by simp)
  have h2 := h ⟨y, 0, x⟩ (by simp)
  simp at h1 h2; omega

/-- OBLIGATION O-UNIV: construct this as a computable definition. No instance exists yet. -/
structure Solver where
  solve : List Constraint → Option (Nat → Nat)
  sound : ∀ cs v, solve cs = some v → Sat v cs
  complete : ∀ cs, solve cs = none → ¬ Satisfiable cs

end DeduKt.Universe
