/-! Polarity analysis, [TYPE-POL-*], for a fragment: one parameter, base types, products, arrows,
    and invariant constructors (mutable cells). Soundness is proved for an arbitrary preorder. -/
namespace DeduKt.Variance

inductive Pol where
  | unused | pos | neg | inv
  deriving DecidableEq

def Pol.join : Pol → Pol → Pol
  | .unused, q => q
  | p, .unused => p
  | .pos, .pos => .pos
  | .neg, .neg => .neg
  | _, _ => .inv

def Pol.flip : Pol → Pol
  | .pos => .neg
  | .neg => .pos
  | p => p

/-- Composition: polarity of an occurrence inside a position of polarity `outer`. -/
def Pol.comp : Pol → Pol → Pol
  | .unused, _ => .unused
  | _, .unused => .unused
  | .pos, p => p
  | .neg, p => p.flip
  | .inv, _ => .inv

inductive Ty where
  | param
  | base (n : Nat)
  | prod (a b : Ty)
  | arrow (a b : Ty)
  | cell (a : Ty)

def polarity : Ty → Pol
  | .param => .pos
  | .base _ => .unused
  | .prod a b => (polarity a).join (polarity b)
  | .arrow a b => (polarity a).flip.join (polarity b)
  | .cell a => Pol.comp .inv (polarity a)

structure Preorder' (α : Type) where
  le : α → α → Prop
  refl : ∀ a, le a a
  trans : ∀ {a b c}, le a b → le b c → le a c

/-- Required relation between two arguments for a parameter used with polarity `p`. -/
def Rel {α} (P : Preorder' α) : Pol → α → α → Prop
  | .unused, _, _ => True
  | .pos, a, b => P.le a b
  | .neg, a, b => P.le b a
  | .inv, a, b => P.le a b ∧ P.le b a

theorem rel_join {α} (P : Preorder' α) {p q a b} (h : Rel P (p.join q) a b) :
    Rel P p a b ∧ Rel P q a b := by
  cases p <;> cases q <;> simp_all [Pol.join, Rel]

theorem rel_flip {α} (P : Preorder' α) {p a b} (h : Rel P p.flip a b) : Rel P p b a := by
  cases p <;> simp_all [Pol.flip, Rel]

/-- A model of types with a subtyping preorder closed under the constructors. -/
structure Model where
  U : Type
  P : Preorder' U
  base : Nat → U
  prod : U → U → U
  arrow : U → U → U
  cell : U → U
  prod_mono : ∀ {a a' b b'}, P.le a a' → P.le b b' → P.le (prod a b) (prod a' b')
  arrow_mono : ∀ {a a' b b'}, P.le a' a → P.le b b' → P.le (arrow a b) (arrow a' b')
  cell_inv : ∀ {a a'}, P.le a a' → P.le a' a → P.le (cell a) (cell a')

def interp (M : Model) (x : M.U) : Ty → M.U
  | .param => x
  | .base n => M.base n
  | .prod a b => M.prod (interp M x a) (interp M x b)
  | .arrow a b => M.arrow (interp M x a) (interp M x b)
  | .cell a => M.cell (interp M x a)

/-- Variance soundness: arguments related according to the computed polarity give subtypes. -/
theorem sound (M : Model) : ∀ (t : Ty) (x y : M.U), Rel M.P (polarity t) x y →
    M.P.le (interp M x t) (interp M y t) := by
  intro t
  induction t with
  | param => intro x y h; exact h
  | base n => intro x y _; exact M.P.refl _
  | prod a b iha ihb =>
    intro x y h
    have ⟨ha, hb⟩ := rel_join M.P h
    exact M.prod_mono (iha x y ha) (ihb x y hb)
  | arrow a b iha ihb =>
    intro x y h
    have ⟨ha, hb⟩ := rel_join M.P h
    exact M.arrow_mono (iha y x (rel_flip M.P ha)) (ihb x y hb)
  | cell a ih =>
    intro x y h
    simp only [polarity] at h
    cases hp : polarity a with
    | unused =>
      have h1 := ih x y (by rw [hp]; trivial)
      have h2 := ih y x (by rw [hp]; trivial)
      exact M.cell_inv h1 h2
    | pos =>
      rw [hp] at h; simp only [Pol.comp, Rel] at h
      exact M.cell_inv (ih x y (by rw [hp]; exact h.1)) (ih y x (by rw [hp]; exact h.2))
    | neg =>
      rw [hp] at h; simp only [Pol.comp, Rel] at h
      exact M.cell_inv (ih x y (by rw [hp]; exact h.2)) (ih y x (by rw [hp]; exact h.1))
    | inv =>
      rw [hp] at h; simp only [Pol.comp, Rel] at h
      exact M.cell_inv (ih x y (by rw [hp]; exact h)) (ih y x (by rw [hp]; exact ⟨h.2, h.1⟩))

end DeduKt.Variance
