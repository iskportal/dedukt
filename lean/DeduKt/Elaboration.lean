/-! Elaboration termination, [ELAB-TERM-001], and the uniqueness gate, [ELAB-AMB-001].
    `run` is total: Lean checks that every recursive goal is on a smaller subject.
    Abstract in the subjects and alternatives; it does not model DeduKt's concrete alternatives. -/
namespace DeduKt.Elaboration

structure Sys where
  Subject : Type
  Result : Type
  measure : Subject → Nat
  /-- Finitely many alternatives, each with finitely many strictly smaller children and a builder. -/
  alts : (s : Subject) → List ((_children : List {c : Subject // measure c < measure s}) ×
    (List Result → List Result))

def run (E : Sys) (s : E.Subject) : List E.Result :=
  (E.alts s).flatMap fun alt =>
    alt.2 (alt.1.flatMap fun c => run E c.val)
termination_by E.measure s
decreasing_by exact c.property

inductive Outcome (α : Type) where
  | noParse | ok (a : α) | ambiguous

def gate {α} : List α → Outcome α
  | [] => .noParse
  | [a] => .ok a
  | _ => .ambiguous

theorem gate_ok {α} {l : List α} {a} (h : gate l = .ok a) : l = [a] := by
  match l, h with
  | [x], h => simp [gate] at h; rw [h]

end DeduKt.Elaboration
