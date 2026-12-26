/-! Nested inductives [KERN-NEST-*] and variants [TYPE-VARI-*].
    These are WORKED INSTANCES inside Lean's own type theory, which supports nested inductives.
    They show the intended eliminator and ι shapes. They are not a proof about DeduKt-CIC. -/
namespace DeduKt.Inductive

inductive Rose where
  | node (label : Nat) (kids : List Rose)

/-- The generalised eliminator carries one motive per nested instance (`Rose`, `List Rose`). -/
noncomputable def Rose.elim {P : Rose → Sort u} {Q : List Rose → Sort u}
    (node : ∀ n ks, Q ks → P (.node n ks)) (nil : Q [])
    (cons : ∀ k ks, P k → Q ks → Q (k :: ks)) (t : Rose) : P t :=
  Rose.rec (motive_1 := P) (motive_2 := Q) node nil cons t

/-- The eliminator at the nested instance `List Rose`. -/
noncomputable def Rose.elimList {P : Rose → Sort u} {Q : List Rose → Sort u}
    (node : ∀ n ks, Q ks → P (.node n ks)) (nil : Q [])
    (cons : ∀ k ks, P k → Q ks → Q (k :: ks)) (l : List Rose) : Q l :=
  Rose.rec_1 (motive_1 := P) (motive_2 := Q) node nil cons l

section
variable {P : Rose → Sort u} {Q : List Rose → Sort u}
  (node : ∀ n ks, Q ks → P (.node n ks)) (nil : Q [])
  (cons : ∀ k ks, P k → Q ks → Q (k :: ks))

/-- ι for the block constructor. -/
theorem Rose.elim_node (n ks) :
    Rose.elim node nil cons (.node n ks) = node n ks (Rose.elimList node nil cons ks) := rfl
/-- ι for the constructors of the enclosing type `List`. -/
theorem Rose.elimList_nil : Rose.elimList node nil cons [] = nil := rfl
theorem Rose.elimList_cons (k ks) : Rose.elimList node nil cons (k :: ks) =
    cons k ks (Rose.elim node nil cons k) (Rose.elimList node nil cons ks) := rfl
end

/- Variants: payload types and the sum form one block; injections are constructors. -/
structure Circle where radius : Nat
structure Rectangle where (width height : Nat)

inductive Shape where
  | circle (c : Circle)
  | rectangle (r : Rectangle)

def inj_circle : Circle → Shape := .circle
def inj_rectangle : Rectangle → Shape := .rectangle

theorem inj_circle_injective {a b} (h : inj_circle a = inj_circle b) : a = b := by
  unfold inj_circle at h; injection h

theorem inj_disjoint (c : Circle) (r : Rectangle) : inj_circle c ≠ inj_rectangle r := by
  unfold inj_circle inj_rectangle; intro h; cases h

theorem shape_cases (s : Shape) : (∃ c, s = inj_circle c) ∨ (∃ r, s = inj_rectangle r) := by
  cases s with
  | circle c => exact .inl ⟨c, rfl⟩
  | rectangle r => exact .inr ⟨r, rfl⟩

/- Well-founded recursion through accessibility only, [KERN-TRAN-WF]. -/
noncomputable def wfFix {α : Sort u} {R : α → α → Prop} {C : α → Sort v} (wf : WellFounded R)
    (F : (x : α) → ((y : α) → R y x → C y) → C x) (x : α) : C x :=
  Acc.rec (motive := fun x _ => C x) (fun x _ ih => F x ih) (wf.apply x)

end DeduKt.Inductive
