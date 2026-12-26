/-! First-order syntactic matching with non-linear metavariables, [PATL-MATCH-*]. Soundness proved. -/
namespace DeduKt.Pattern

inductive Term where
  | leaf (s : Nat)
  | node (f : Nat) (l r : Term)
  deriving DecidableEq

inductive Pat where
  | mvar (x : Nat)
  | leaf (s : Nat)
  | node (f : Nat) (l r : Pat)

abbrev Sub := Nat → Option Term

def bind (σ : Sub) (x : Nat) (t : Term) : Option Sub :=
  match σ x with
  | none => some (fun y => if y = x then some t else σ y)
  | some u => if u = t then some σ else none

def matchP : Pat → Term → Sub → Option Sub
  | .mvar x, t, σ => bind σ x t
  | .leaf s, .leaf s', σ => if s = s' then some σ else none
  | .node f p q, .node g a b, σ =>
      if f = g then (matchP p a σ).bind (matchP q b) else none
  | _, _, _ => none

def inst (σ : Sub) : Pat → Option Term
  | .mvar x => σ x
  | .leaf s => some (.leaf s)
  | .node f p q => do
      let a ← inst σ p
      let b ← inst σ q
      some (.node f a b)

def Ext (σ τ : Sub) : Prop := ∀ x t, σ x = some t → τ x = some t

theorem ext_trans {a b c} (h : Ext a b) (k : Ext b c) : Ext a c := fun x t e => k x t (h x t e)

theorem inst_ext {σ τ} (h : Ext σ τ) : ∀ p t, inst σ p = some t → inst τ p = some t := by
  intro p
  induction p with
  | mvar x => intro t e; exact h x t e
  | leaf s => intro t e; exact e
  | node f p q ihp ihq =>
    intro t e
    simp only [inst, Option.bind_eq_bind] at e ⊢
    cases hp : inst σ p with
    | none => simp [hp] at e
    | some a =>
      cases hq : inst σ q with
      | none => simp [hp, hq] at e
      | some b =>
        simp [hp, hq] at e
        simp [ihp a hp, ihq b hq, e]

theorem bind_sound {σ x t σ'} (h : bind σ x t = some σ') : Ext σ σ' ∧ σ' x = some t := by
  unfold bind at h
  cases hx : σ x with
  | none =>
    simp [hx] at h; subst h
    refine ⟨?_, by simp⟩
    intro y u hy
    by_cases c : y = x
    · subst c; rw [hx] at hy; cases hy
    · simp [c, hy]
  | some u =>
    simp [hx] at h
    obtain ⟨e, rfl⟩ := h
    exact ⟨fun _ _ h => h, by rw [hx, e]⟩

/-- A successful match extends the substitution and instantiates the pattern to the term. -/
theorem match_sound : ∀ p t σ σ', matchP p t σ = some σ' → Ext σ σ' ∧ inst σ' p = some t := by
  intro p
  induction p with
  | mvar x => intro t σ σ' h; exact bind_sound (by simpa [matchP] using h)
  | leaf s =>
    intro t σ σ' h
    cases t with
    | leaf s' =>
      simp [matchP] at h
      obtain ⟨e, rfl⟩ := h
      exact ⟨fun _ _ h => h, by simp [inst, e]⟩
    | node => simp [matchP] at h
  | node f p q ihp ihq =>
    intro t σ σ' h
    cases t with
    | leaf => simp [matchP] at h
    | node g a b =>
      simp only [matchP] at h
      split at h
      next e =>
        cases hm : matchP p a σ with
        | none => simp [hm] at h
        | some τ =>
          simp [hm] at h
          have ⟨e₁, i₁⟩ := ihp a σ τ hm
          have ⟨e₂, i₂⟩ := ihq b τ σ' h
          refine ⟨ext_trans e₁ e₂, ?_⟩
          simp [inst, inst_ext e₂ p a i₁, i₂, e]
      next => cases h

end DeduKt.Pattern
