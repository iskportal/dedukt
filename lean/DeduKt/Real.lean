/-! Real semantics, [NUM-DEN-*] and certificates [NUM-CERT-*], over an ABSTRACT ordered carrier.
    Without Mathlib the construction of ℝ is not formalised here. -/
namespace DeduKt.Real

structure Carrier where
  R : Type
  zero : R
  le : R → R → Prop
  near : Nat → R → R → Prop          -- |x - y| ≤ 2^-b
  /-- Archimedean separation. An assumption of this model, to be proved for ℝ. -/
  separated : ∀ x y, (∀ b, near b x y) → x = y

variable (C : Carrier)

structure Interval where
  lo : C.R
  hi : C.R

/-- A valid oracle: every interval has width bound, checked through any two enclosed points. -/
structure Oracle where
  approx : Nat → Interval C
  narrow : ∀ b x y, C.le (approx b).lo x → C.le x (approx b).hi →
    C.le (approx b).lo y → C.le y (approx b).hi → C.near b x y

def Denotes (o : Oracle C) (r : C.R) : Prop := ∀ b, C.le (o.approx b).lo r ∧ C.le r (o.approx b).hi

theorem denotes_unique {o : Oracle C} {r s} (hr : Denotes C o r) (hs : Denotes C o s) : r = s :=
  C.separated r s fun b => o.narrow b r s (hr b).1 (hr b).2 (hs b).1 (hs b).2

/-- A computational certificate: an interval at some precision that excludes zero. -/
structure SeparationWitness (o : Oracle C) where
  bits : Nat
  excludes : ¬ (C.le (o.approx bits).lo C.zero ∧ C.le C.zero (o.approx bits).hi)

/-- A computational certificate implies the mathematical one for the denoted number. -/
theorem witness_sound {o : Oracle C} {r} (d : Denotes C o r) (w : SeparationWitness C o) :
    r ≠ C.zero := fun h => w.excludes (h ▸ d w.bits)

/-- OBLIGATION O-REAL-OPS: every runtime operation preserves denotation. -/
def Preserves (op : Oracle C → Oracle C → Oracle C) (sem : C.R → C.R → C.R) : Prop :=
  ∀ a b r s, Denotes C a r → Denotes C b s → Denotes C (op a b) (sem r s)

end DeduKt.Real
