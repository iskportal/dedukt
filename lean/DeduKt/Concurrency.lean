/-! Structured task scopes, [CONC-SCOPE-*]. An abstraction: it tracks task status and parentage only.
    Proved: in every reachable state, a finished task has no unfinished child. -/
namespace DeduKt.Concurrency

inductive Status where
  | running | done
  deriving DecidableEq

structure State where
  n : Nat
  parent : Nat → Nat
  status : Nat → Status

def init : State := { n := 1, parent := fun _ => 0, status := fun _ => .running }

def upd {α} (f : Nat → α) (i : Nat) (v : α) : Nat → α := fun j => if j = i then v else f j

inductive Step : State → State → Prop where
  | spawn (s : State) (p : Nat) : p < s.n → s.status p = .running →
      Step s { n := s.n + 1, parent := upd s.parent s.n p, status := upd s.status s.n .running }
  | finish (s : State) (t : Nat) : t < s.n → s.status t = .running →
      (∀ c, c < s.n → c ≠ t → s.parent c = t → s.status c = .done) →
      Step s { s with status := upd s.status t .done }

inductive Reach : State → Prop where
  | init : Reach init
  | step {s t} : Reach s → Step s t → Reach t

def Inv (s : State) : Prop :=
  ∀ c, c < s.n → c ≠ s.parent c → s.status (s.parent c) = .done → s.status c = .done

def Wf (s : State) : Prop := 0 < s.n ∧ ∀ c, c < s.n → s.parent c < s.n

theorem spawn_inv (s : State) (p : Nat) (hp : p < s.n) (hrun : s.status p = .running)
    (hpar : ∀ c, c < s.n → s.parent c < s.n) (hinv : Inv s) :
    Wf { n := s.n + 1, parent := upd s.parent s.n p, status := upd s.status s.n .running } ∧
    Inv { n := s.n + 1, parent := upd s.parent s.n p, status := upd s.status s.n .running } := by
    refine ⟨⟨Nat.succ_pos _, ?_⟩, ?_⟩
    · intro c hc
      change c < s.n + 1 at hc
      change upd s.parent s.n p c < s.n + 1
      unfold upd
      split
      next => omega
      next e => have := hpar c (by omega); omega
    · intro c hc hne hdone
      change c < s.n + 1 at hc
      change c ≠ upd s.parent s.n p c at hne
      change upd s.status s.n .running (upd s.parent s.n p c) = .done at hdone
      change upd s.status s.n .running c = .done
      by_cases e : c = s.n
      · have h1 : upd s.parent s.n p c = p := by simp [upd, e]
        have h2 : p ≠ s.n := by omega
        rw [h1] at hdone
        simp [upd, h2, hrun] at hdone
      · have hc' : c < s.n := by omega
        have h1 : upd s.parent s.n p c = s.parent c := by simp [upd, e]
        have h2 : s.parent c ≠ s.n := by have := hpar c hc'; omega
        rw [h1] at hdone hne
        simp [upd, h2] at hdone
        simp [upd, e]
        exact hinv c hc' hne hdone
theorem finish_inv (s : State) (t : Nat)
    (hch : ∀ c, c < s.n → c ≠ t → s.parent c = t → s.status c = .done)
    (hpos : 0 < s.n) (hpar : ∀ c, c < s.n → s.parent c < s.n) (hinv : Inv s) :
    Wf { s with status := upd s.status t .done } ∧ Inv { s with status := upd s.status t .done } := by
    refine ⟨⟨hpos, hpar⟩, ?_⟩
    intro c hc hne hdone
    change upd s.status t .done (s.parent c) = .done at hdone
    change upd s.status t .done c = .done
    by_cases e : c = t
    · simp [upd, e]
    · simp [upd, e]
      by_cases f : s.parent c = t
      · exact hch c hc e f
      · simp [upd, f] at hdone
        exact hinv c hc hne hdone

theorem inv_step {s t : State} (st : Step s t) (hw : Wf s) (hinv : Inv s) : Wf t ∧ Inv t := by
  cases st with
  | spawn p hp hrun => exact spawn_inv _ p hp hrun hw.2 hinv
  | finish t' _ _ hch => exact finish_inv _ t' hch hw.1 hw.2 hinv

theorem inv_reach {s} (h : Reach s) : Wf s ∧ Inv s := by
  induction h with
  | init =>
    refine ⟨⟨Nat.one_pos, fun c _ => Nat.one_pos⟩, fun c _ _ h => ?_⟩
    change Status.running = Status.done at h
    cases h
  | step _ st ih => exact inv_step st ih.1 ih.2

end DeduKt.Concurrency
