/-! Obligations whose subject is not yet encoded. Each is a statement over an abstract interface:
    it fixes the FORM of the theorem. Instantiating the interface with DeduKt is part of the obligation.
    None of these is verified. -/
namespace DeduKt.Obligations

/-- O-ELAB-CORRECT: elaboration is sound and complete for declarative typing. -/
structure Elaboration where
  Surface : Type
  Core : Type
  Declarative : Surface → Core → Prop
  WellTyped : Core → Prop
  elaborate : Surface → Option Core

def Elaboration.Sound (E : Elaboration) : Prop :=
  ∀ s c, E.elaborate s = some c → E.Declarative s c ∧ E.WellTyped c
def Elaboration.Complete (E : Elaboration) : Prop :=
  ∀ s c, E.Declarative s c → (∀ c', E.Declarative s c' → c' = c) → E.elaborate s = some c

/-- O-ERASE: erasing proofs preserves observable behaviour. -/
structure Erasure where
  Prog : Type
  Erased : Type
  Value : Type
  eval : Prog → Value → Prop
  eval' : Erased → Value → Prop
  erase : Prog → Erased

def Erasure.Adequate (E : Erasure) : Prop := ∀ p v, E.eval p v ↔ E.eval' (E.erase p) v

/-- O-CONC-DRF: data-race-free programs have only sequentially consistent executions. -/
structure Memory where
  Prog : Type
  Exec : Type
  allowed : Prog → Exec → Prop
  sc : Exec → Prop
  racy : Exec → Prop

def Memory.DRFSC (M : Memory) : Prop :=
  ∀ p, (∀ e, M.allowed p e → M.sc e → ¬ M.racy e) → ∀ e, M.allowed p e → M.sc e

/-- O-TRAN: translation of `when` and recursion yields well-typed kernel terms with the same equations. -/
structure Translation where
  Src : Type
  Term : Type
  Accepted : Src → Prop
  KernelTyped : Term → Prop
  Equations : Src → Term → Prop
  translate : Src → Term

def Translation.Correct (T : Translation) : Prop :=
  ∀ s, T.Accepted s → T.KernelTyped (T.translate s) ∧ T.Equations s (T.translate s)

/-- O-NOTATION: a notation expansion preserves type and meaning. -/
structure Notation where
  Surf : Type
  Core : Type
  Ty : Type
  Val : Type
  expand : Surf → Core → Prop
  target : Surf → Core
  typeOf : Core → Ty → Prop
  eval : Core → Val → Prop

def Notation.Faithful (N : Notation) : Prop :=
  ∀ s c, N.expand s c → (∀ τ, N.typeOf c τ ↔ N.typeOf (N.target s) τ) ∧
    (∀ v, N.eval c v ↔ N.eval (N.target s) v)

/-- O-CORE-SAFE: progress and preservation for the FULL canonical language (not encoded). -/
structure Machine where
  Config : Type
  Ty : Type
  WellTyped : Config → Ty → Prop
  Final : Config → Prop
  Deadlocked : Config → Prop
  Step : Config → Config → Prop

def Machine.Safe (M : Machine) : Prop :=
  (∀ c τ, M.WellTyped c τ → M.Final c ∨ M.Deadlocked c ∨ ∃ c', M.Step c c') ∧
  (∀ c c' τ, M.WellTyped c τ → M.Step c c' → M.WellTyped c' τ)

/-- O-KERN-FULL and O-ELIM-NESTED: the kernel WITH inductive families, nested ι, δ and quotation. -/
structure KernelCalculus where
  Term : Type
  Ctx : Type
  empty : Ctx
  falsum : Term
  HasType : Ctx → Term → Term → Prop
  Conv : Ctx → Term → Term → Term → Prop

def KernelCalculus.SubjectReduction (K : KernelCalculus) : Prop :=
  ∀ Γ t u a, K.Conv Γ t u a → K.HasType Γ t a ∧ K.HasType Γ u a
def KernelCalculus.Consistent (K : KernelCalculus) : Prop := ¬ ∃ t, K.HasType K.empty t K.falsum

/-- O-REAL-MODEL: there is a model of the kernel in which the Real axioms hold, every runtime
    oracle denotes, and representation-dependent operations are not kernel constants. -/
structure RealModel (K : KernelCalculus) where
  Model : Type
  satisfies : Model → Prop

def RealModel.Exists {K} (M : RealModel K) : Prop := ∃ m, M.satisfies m

/-- O-REAL-DEN (existence half): every valid runtime oracle denotes some real. -/
structure OracleExistence where
  Oracle : Type
  R : Type
  Denotes : Oracle → R → Prop

def OracleExistence.Total (O : OracleExistence) : Prop := ∀ o, ∃ r, O.Denotes o r

/-- O-EFF: an expression with effect set ε performs no effect outside ε. -/
structure EffectSemantics where
  Expr : Type
  Eff : Type
  HasEff : Expr → Eff → Prop
  Performs : Expr → Eff → Prop
  Sub : Eff → Eff → Prop

def EffectSemantics.Sound (S : EffectSemantics) : Prop :=
  ∀ e ε δ, S.HasEff e ε → S.Performs e δ → S.Sub δ ε

/-- O-GEN: a solution returned by generic inference satisfies every constraint and is principal. -/
structure Inference where
  Constraints : Type
  Solution : Type
  Satisfies : Solution → Constraints → Prop
  le : Solution → Solution → Prop
  solve : Constraints → Option Solution

def Inference.Correct (I : Inference) : Prop :=
  ∀ c s, I.solve c = some s → I.Satisfies s c ∧ ∀ t, I.Satisfies t c → I.le s t

end DeduKt.Obligations
