/-! Simply typed fragment of `Core`: variables, unit, functions, pairs.
    This is a FRAGMENT. It omits subtyping, contexts, mutation, effects, exceptions and laziness.
    Every theorem here is proved. -/
namespace DeduKt.Core

inductive Ty where
  | unit
  | arrow (a b : Ty)
  | prod (a b : Ty)
  deriving DecidableEq

inductive Tm where
  | var (n : Nat)
  | star
  | lam (a : Ty) (body : Tm)
  | app (f a : Tm)
  | pair (a b : Tm)
  | fst (p : Tm)
  | snd (p : Tm)

abbrev Ctx := Nat → Option Ty
def Ctx.empty : Ctx := fun _ => none
def Ctx.cons (a : Ty) (Γ : Ctx) : Ctx
  | 0 => some a
  | n+1 => Γ n

inductive HasType : Ctx → Tm → Ty → Prop where
  | var {Γ n a} : Γ n = some a → HasType Γ (.var n) a
  | star {Γ} : HasType Γ .star .unit
  | lam {Γ a b t} : HasType (Ctx.cons a Γ) t b → HasType Γ (.lam a t) (.arrow a b)
  | app {Γ f x a b} : HasType Γ f (.arrow a b) → HasType Γ x a → HasType Γ (.app f x) b
  | pair {Γ x y a b} : HasType Γ x a → HasType Γ y b → HasType Γ (.pair x y) (.prod a b)
  | fst {Γ p a b} : HasType Γ p (.prod a b) → HasType Γ (.fst p) a
  | snd {Γ p a b} : HasType Γ p (.prod a b) → HasType Γ (.snd p) b

def upr (r : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n+1 => r n + 1

def rename (r : Nat → Nat) : Tm → Tm
  | .var n => .var (r n)
  | .star => .star
  | .lam a t => .lam a (rename (upr r) t)
  | .app f x => .app (rename r f) (rename r x)
  | .pair x y => .pair (rename r x) (rename r y)
  | .fst p => .fst (rename r p)
  | .snd p => .snd (rename r p)

def up (s : Nat → Tm) : Nat → Tm
  | 0 => .var 0
  | n+1 => rename Nat.succ (s n)

def subst (s : Nat → Tm) : Tm → Tm
  | .var n => s n
  | .star => .star
  | .lam a t => .lam a (subst (up s) t)
  | .app f x => .app (subst s f) (subst s x)
  | .pair x y => .pair (subst s x) (subst s y)
  | .fst p => .fst (subst s p)
  | .snd p => .snd (subst s p)

/-- Weakening, in its general renaming form. -/
theorem rename_typing {Γ t a} (h : HasType Γ t a) :
    ∀ {Δ : Ctx} {r : Nat → Nat}, (∀ n b, Γ n = some b → Δ (r n) = some b) → HasType Δ (rename r t) a := by
  induction h with
  | var h => intro Δ r hr; exact .var (hr _ _ h)
  | star => intro Δ r _; exact .star
  | lam _ ih =>
    intro Δ r hr
    refine .lam (ih ?_)
    intro n c hn
    cases n with
    | zero => exact hn
    | succ m => exact hr m c hn
  | app _ _ ih₁ ih₂ => intro Δ r hr; exact .app (ih₁ hr) (ih₂ hr)
  | pair _ _ ih₁ ih₂ => intro Δ r hr; exact .pair (ih₁ hr) (ih₂ hr)
  | fst _ ih => intro Δ r hr; exact .fst (ih hr)
  | snd _ ih => intro Δ r hr; exact .snd (ih hr)

theorem weakening {Γ t a b} (h : HasType Γ t a) : HasType (Ctx.cons b Γ) (rename Nat.succ t) a :=
  rename_typing h (fun _ _ hn => hn)

theorem substitution {Γ t a} (h : HasType Γ t a) :
    ∀ {Δ : Ctx} {s : Nat → Tm}, (∀ n b, Γ n = some b → HasType Δ (s n) b) → HasType Δ (subst s t) a := by
  induction h with
  | var h => intro Δ s hs; exact hs _ _ h
  | star => intro Δ s _; exact .star
  | lam _ ih =>
    intro Δ s hs
    refine .lam (ih ?_)
    intro n c hn
    cases n with
    | zero => exact .var hn
    | succ m => exact weakening (hs m c hn)
  | app _ _ ih₁ ih₂ => intro Δ s hs; exact .app (ih₁ hs) (ih₂ hs)
  | pair _ _ ih₁ ih₂ => intro Δ s hs; exact .pair (ih₁ hs) (ih₂ hs)
  | fst _ ih => intro Δ s hs; exact .fst (ih hs)
  | snd _ ih => intro Δ s hs; exact .snd (ih hs)

inductive Value : Tm → Prop where
  | star : Value .star
  | lam {a t} : Value (.lam a t)
  | pair {x y} : Value x → Value y → Value (.pair x y)

def inst (v : Tm) : Nat → Tm
  | 0 => v
  | n+1 => .var n

/-- Left-to-right call-by-value. -/
inductive Step : Tm → Tm → Prop where
  | app₁ {f f' x} : Step f f' → Step (.app f x) (.app f' x)
  | app₂ {f x x'} : Value f → Step x x' → Step (.app f x) (.app f x')
  | beta {a t v} : Value v → Step (.app (.lam a t) v) (subst (inst v) t)
  | pair₁ {x x' y} : Step x x' → Step (.pair x y) (.pair x' y)
  | pair₂ {x y y'} : Value x → Step y y' → Step (.pair x y) (.pair x y')
  | fst₁ {p p'} : Step p p' → Step (.fst p) (.fst p')
  | snd₁ {p p'} : Step p p' → Step (.snd p) (.snd p')
  | fstβ {x y} : Value x → Value y → Step (.fst (.pair x y)) x
  | sndβ {x y} : Value x → Value y → Step (.snd (.pair x y)) y

theorem preservation {t t'} (hs : Step t t') : ∀ {Γ a}, HasType Γ t a → HasType Γ t' a := by
  induction hs with
  | app₁ _ ih => intro Γ a h; cases h with | app hf hx => exact .app (ih hf) hx
  | app₂ _ _ ih => intro Γ a h; cases h with | app hf hx => exact .app hf (ih hx)
  | beta _ =>
    intro Γ a h
    cases h with
    | app hf hx =>
      cases hf with
      | lam hb =>
        refine substitution hb ?_
        intro n c hn
        cases n with
        | zero => simp only [Ctx.cons, Option.some.injEq] at hn; subst hn; exact hx
        | succ m => exact .var hn
  | pair₁ _ ih => intro Γ a h; cases h with | pair hx hy => exact .pair (ih hx) hy
  | pair₂ _ _ ih => intro Γ a h; cases h with | pair hx hy => exact .pair hx (ih hy)
  | fst₁ _ ih => intro Γ a h; cases h with | fst hp => exact .fst (ih hp)
  | snd₁ _ ih => intro Γ a h; cases h with | snd hp => exact .snd (ih hp)
  | fstβ _ _ => intro Γ a h; cases h with | fst hp => cases hp with | pair hx _ => exact hx
  | sndβ _ _ => intro Γ a h; cases h with | snd hp => cases hp with | pair _ hy => exact hy

theorem progress {t a} (h : HasType Ctx.empty t a) : Value t ∨ ∃ t', Step t t' := by
  generalize hΓ : Ctx.empty = Γ at h
  induction h with
  | var hv => subst hΓ; cases hv
  | star => exact .inl .star
  | lam _ _ => exact .inl .lam
  | app hf _ ih₁ ih₂ =>
    right
    rcases ih₁ hΓ with vf | ⟨f', sf⟩
    · rcases ih₂ hΓ with vx | ⟨x', sx⟩
      · cases vf with
        | lam => exact ⟨_, .beta vx⟩
        | star => cases hf
        | pair _ _ => cases hf
      · exact ⟨_, .app₂ vf sx⟩
    · exact ⟨_, .app₁ sf⟩
  | pair _ _ ih₁ ih₂ =>
    rcases ih₁ hΓ with vx | ⟨x', sx⟩
    · rcases ih₂ hΓ with vy | ⟨y', sy⟩
      · exact .inl (.pair vx vy)
      · exact .inr ⟨_, .pair₂ vx sy⟩
    · exact .inr ⟨_, .pair₁ sx⟩
  | fst hp ih =>
    right
    rcases ih hΓ with vp | ⟨p', sp⟩
    · cases vp with
      | pair vx vy => exact ⟨_, .fstβ vx vy⟩
      | star => cases hp
      | lam => cases hp
    · exact ⟨_, .fst₁ sp⟩
  | snd hp ih =>
    right
    rcases ih hΓ with vp | ⟨p', sp⟩
    · cases vp with
      | pair vx vy => exact ⟨_, .sndβ vx vy⟩
      | star => cases hp
      | lam => cases hp
    · exact ⟨_, .snd₁ sp⟩

inductive Steps : Tm → Tm → Prop where
  | refl (t) : Steps t t
  | tail {t u v} : Steps t u → Step u v → Steps t v

theorem type_safety {t u a} (h : HasType Ctx.empty t a) (hs : Steps t u) :
    Value u ∨ ∃ u', Step u u' := by
  have hu : HasType Ctx.empty u a := by
    induction hs with
    | refl => exact h
    | tail _ s ih => exact preservation s ih
  exact progress hu

end DeduKt.Core
