/-! Principal instantiation, [TYPE-INF-006]: in a partial order a principal solution is unique. -/
namespace DeduKt.Generics

structure PartialOrder' (α : Type) where
  le : α → α → Prop
  antisymm : ∀ {a b}, le a b → le b a → a = b

def Principal {α} (O : PartialOrder' α) (lower : List α) (s : α) : Prop :=
  (∀ l ∈ lower, O.le l s) ∧ ∀ u, (∀ l ∈ lower, O.le l u) → O.le s u

theorem principal_unique {α} (O : PartialOrder' α) {lower s t}
    (hs : Principal O lower s) (ht : Principal O lower t) : s = t :=
  O.antisymm (hs.2 t ht.1) (ht.2 s hs.1)

end DeduKt.Generics
