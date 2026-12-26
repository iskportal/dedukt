import DeduKt.Kernel

/-! Set-theoretic soundness of the kernel fragment over an abstract model.
    NOT proved here: that a `Model` exists. So `Kernel.consistency` is still open. -/
namespace DeduKt.Kernel

/-! ### Step 1: the model interface -/

structure Model where
  V : Type
  Mem : V → V → Prop
  U : Sort' → V
  pi : V → (V → V) → V
  lam : V → (V → V) → V
  app : V → V → V
  sig : V → (V → V) → V
  pair : V → V → V
  fst : V → V
  snd : V → V
  unit : V
  star : V
  -- universes
  U_mem : ∀ s, Mem (U s) (U (axiomSort s))
  U_cumul : ∀ {A i j}, i ≤ j → Mem A (U (.type i)) → Mem A (U (.type j))
  pi_form : ∀ {A B s t}, Mem A (U s) → (∀ x, Mem x A → Mem (B x) (U t)) →
    Mem (pi A B) (U (sortOfPi s t))
  sig_form : ∀ {A B s t}, Mem A (U s) → (∀ x, Mem x A → Mem (B x) (U t)) →
    Mem (sig A B) (U (sortOfSigma s t))
  irrel : ∀ {P p q}, Mem P (U .prop) → Mem p P → Mem q P → p = q
  -- functions
  pi_ext : ∀ {A B B'}, (∀ x, Mem x A → B x = B' x) → pi A B = pi A B'
  lam_ext : ∀ {A f g}, (∀ x, Mem x A → f x = g x) → lam A f = lam A g
  lam_mem : ∀ {A B f}, (∀ x, Mem x A → Mem (f x) (B x)) → Mem (lam A f) (pi A B)
  app_mem : ∀ {A B f x}, Mem f (pi A B) → Mem x A → Mem (app f x) (B x)
  beta : ∀ {A f x}, Mem x A → app (lam A f) x = f x
  eta : ∀ {A B f}, Mem f (pi A B) → f = lam A (app f)
  pi_sub : ∀ {A B B'}, (∀ x, Mem x A → ∀ z, Mem z (B x) → Mem z (B' x)) →
    ∀ f, Mem f (pi A B) → Mem f (pi A B')
  -- pairs
  sig_ext : ∀ {A B B'}, (∀ x, Mem x A → B x = B' x) → sig A B = sig A B'
  pair_mem : ∀ {A B x y}, Mem x A → Mem y (B x) → Mem (pair x y) (sig A B)
  fst_mem : ∀ {A B p}, Mem p (sig A B) → Mem (fst p) A
  snd_mem : ∀ {A B p}, Mem p (sig A B) → Mem (snd p) (B (fst p))
  fst_pair : ∀ x y, fst (pair x y) = x
  snd_pair : ∀ x y, snd (pair x y) = y
  surj : ∀ {A B p}, Mem p (sig A B) → p = pair (fst p) (snd p)
  sig_sub : ∀ {A A' B B'}, (∀ x, Mem x A → Mem x A') →
    (∀ x, Mem x A → ∀ z, Mem z (B x) → Mem z (B' x)) → ∀ p, Mem p (sig A B) → Mem p (sig A' B')
  -- unit and the empty proposition
  unit_form : Mem unit (U (.type 0))
  star_mem : Mem star unit
  unit_eta : ∀ {x}, Mem x unit → x = star
  empty : ∃ e, Mem e (U .prop) ∧ ∀ x, ¬ Mem x e

namespace Model
variable (M : Model)

def cons (x : M.V) (ρ : Nat → M.V) : Nat → M.V
  | 0 => x
  | n+1 => ρ n

def eval : Tm → (Nat → M.V) → M.V
  | .var n, ρ => ρ n
  | .sort s, _ => M.U s
  | .pi a b, ρ => M.pi (eval a ρ) fun x => eval b (M.cons x ρ)
  | .lam a t, ρ => M.lam (eval a ρ) fun x => eval t (M.cons x ρ)
  | .app f a, ρ => M.app (eval f ρ) (eval a ρ)
  | .sigma a b, ρ => M.sig (eval a ρ) fun x => eval b (M.cons x ρ)
  | .pair _ t u, ρ => M.pair (eval t ρ) (eval u ρ)
  | .fst p, ρ => M.fst (eval p ρ)
  | .snd p, ρ => M.snd (eval p ρ)
  | .unit, _ => M.unit
  | .star, _ => M.star

theorem cons_upr (x : M.V) (ρ : Nat → M.V) (r : Nat → Nat) :
    (fun n => M.cons x ρ (upr r n)) = M.cons x (fun n => ρ (r n)) := by
  funext n; cases n <;> rfl

theorem eval_rename (t : Tm) : ∀ r ρ, M.eval (rename r t) ρ = M.eval t (fun n => ρ (r n)) := by
  induction t <;> intro r ρ <;> simp [rename, eval, cons_upr, *]

theorem eval_up (x : M.V) (ρ : Nat → M.V) (s : Nat → Tm) :
    (fun n => M.eval (up s n) (M.cons x ρ)) = M.cons x (fun n => M.eval (s n) ρ) := by
  funext n; cases n with
  | zero => rfl
  | succ n => simp only [up, eval_rename]; rfl

theorem eval_subst (t : Tm) : ∀ s ρ, M.eval (subst s t) ρ = M.eval t (fun n => M.eval (s n) ρ) := by
  induction t <;> intro s ρ <;> simp [subst, eval, eval_up, *]

theorem eval_inst (u t : Tm) (ρ : Nat → M.V) :
    M.eval (inst u t) ρ = M.eval t (M.cons (M.eval u ρ) ρ) := by
  unfold inst
  rw [eval_subst]
  refine congrArg (M.eval t) ?_
  funext n; cases n <;> rfl

theorem eval_weaken (t : Tm) (x : M.V) (ρ : Nat → M.V) :
    M.eval (rename Nat.succ t) (M.cons x ρ) = M.eval t ρ := by
  rw [eval_rename]; rfl

/-- `ρ` inhabits `Γ`. -/
def Env (Γ : Ctx) (ρ : Nat → M.V) : Prop :=
  ∀ n a, lookup Γ n = some a → M.Mem (ρ n) (M.eval a ρ)

theorem Env.cons {Γ ρ a x} (h : M.Env Γ ρ) (hx : M.Mem x (M.eval a ρ)) :
    M.Env (a :: Γ) (M.cons x ρ) := by
  intro n c hc
  cases n with
  | zero =>
    simp only [lookup, Option.some.injEq] at hc; subst hc
    rw [eval_weaken]; exact hx
  | succ n =>
    simp only [lookup, Option.map_eq_some_iff] at hc
    obtain ⟨d, hd, rfl⟩ := hc
    rw [eval_weaken]; exact h n d hd

/-! ### Step 2: the fundamental lemma -/

mutual
theorem sound_ty {Γ t a} (h : HasType Γ t a) :
    ∀ ρ, M.Env Γ ρ → M.Mem (M.eval t ρ) (M.eval a ρ) :=
  match h with
  -- variables, universes
  | .var h => fun _ hρ => hρ _ _ h
  | .sort => fun _ _ => M.U_mem _
  -- Π
  | .pi ha hb => fun ρ hρ =>
    M.pi_form (sound_ty ha ρ hρ) fun _ hx => sound_ty hb _ (hρ.cons M hx)
  | .lam _ ht => fun _ hρ => M.lam_mem fun _ hx => sound_ty ht _ (hρ.cons M hx)
  | .app hf hx => fun ρ hρ => by
    rw [eval_inst]; exact M.app_mem (sound_ty hf ρ hρ) (sound_ty hx ρ hρ)
  -- Σ
  | .sigma ha hb => fun ρ hρ =>
    M.sig_form (sound_ty ha ρ hρ) fun _ hx => sound_ty hb _ (hρ.cons M hx)
  | .pair _ ht hu => fun ρ hρ => by
    refine M.pair_mem (sound_ty ht ρ hρ) ?_
    have := sound_ty hu ρ hρ
    rwa [eval_inst] at this
  | .fst hp => fun ρ hρ => M.fst_mem (sound_ty hp ρ hρ)
  | .snd hp => fun ρ hρ => by
    rw [eval_inst]; exact M.snd_mem (sound_ty hp ρ hρ)
  -- unit, conversion
  | .unit => fun _ _ => M.unit_form
  | .star => fun _ _ => M.star_mem
  | .conv ht _ hs => fun ρ hρ => sound_sub hs ρ hρ _ (sound_ty ht ρ hρ)

theorem sound_eq {Γ t u a} (h : Eq' Γ t u a) :
    ∀ ρ, M.Env Γ ρ → M.eval t ρ = M.eval u ρ ∧ M.Mem (M.eval t ρ) (M.eval a ρ) :=
  match h with
  -- equivalence
  | .refl h => fun ρ hρ => ⟨rfl, sound_ty h ρ hρ⟩
  | .symm e => fun ρ hρ => by
    obtain ⟨h1, h2⟩ := sound_eq e ρ hρ
    exact ⟨h1.symm, h1 ▸ h2⟩
  | .trans e f => fun ρ hρ =>
    ⟨(sound_eq e ρ hρ).1.trans (sound_eq f ρ hρ).1, (sound_eq e ρ hρ).2⟩
  -- computation
  | .beta ht hx => fun ρ hρ => by
    have X := sound_ty hx ρ hρ
    have T := sound_ty ht _ (hρ.cons M X)
    simp only [eval, eval_inst]
    rw [M.beta X]; exact ⟨rfl, T⟩
  | .fstβ h => fun ρ hρ => by
    have P := M.fst_mem (sound_ty h ρ hρ)
    simp only [eval] at P ⊢
    exact ⟨M.fst_pair _ _, P⟩
  | .sndβ h => fun ρ hρ => by
    have P := M.snd_mem (sound_ty h ρ hρ)
    simp only [eval] at P ⊢
    rw [M.fst_pair] at P
    exact ⟨M.snd_pair _ _, by rw [eval_inst]; exact P⟩
  -- η and irrelevance
  | .etaPi hf => fun ρ hρ => by
    have F := sound_ty hf ρ hρ
    refine ⟨?_, F⟩
    simp only [eval, eval_weaken]
    exact M.eta F
  | .etaSigma hp => fun ρ hρ => by
    have P := sound_ty hp ρ hρ
    exact ⟨M.surj P, P⟩
  | .etaUnit h => fun ρ hρ => by
    have P := sound_ty h ρ hρ
    exact ⟨M.unit_eta P, P⟩
  | .irrel hP hp hq => fun ρ hρ => by
    have P := sound_ty hp ρ hρ
    exact ⟨M.irrel (sound_ty hP ρ hρ) P (sound_ty hq ρ hρ), P⟩
  -- congruences
  | .congPi e f => fun ρ hρ => by
    obtain ⟨ha, A⟩ := sound_eq e ρ hρ
    have B := fun x hx => sound_eq f _ (hρ.cons M (x := x) hx)
    refine ⟨?_, M.pi_form A fun x hx => (B x hx).2⟩
    simp only [eval]; rw [← ha]; exact M.pi_ext fun x hx => (B x hx).1
  | .congSigma e f => fun ρ hρ => by
    obtain ⟨ha, A⟩ := sound_eq e ρ hρ
    have B := fun x hx => sound_eq f _ (hρ.cons M (x := x) hx)
    refine ⟨?_, M.sig_form A fun x hx => (B x hx).2⟩
    simp only [eval]; rw [← ha]; exact M.sig_ext fun x hx => (B x hx).1
  | .congLam _ e => fun ρ hρ => by
    have B := fun x hx => sound_eq e _ (hρ.cons M (x := x) hx)
    exact ⟨M.lam_ext fun x hx => (B x hx).1, M.lam_mem fun x hx => (B x hx).2⟩
  | .congApp e f => fun ρ hρ => by
    obtain ⟨h1, F⟩ := sound_eq e ρ hρ
    obtain ⟨h2, X⟩ := sound_eq f ρ hρ
    refine ⟨by simp only [eval, h1, h2], ?_⟩
    rw [eval_inst]; exact M.app_mem F X
  | .congPair _ e f => fun ρ hρ => by
    obtain ⟨h1, T⟩ := sound_eq e ρ hρ
    obtain ⟨h2, U⟩ := sound_eq f ρ hρ
    rw [eval_inst] at U
    exact ⟨by simp only [eval, h1, h2], M.pair_mem T U⟩
  | .congFst e => fun ρ hρ => by
    obtain ⟨h1, P⟩ := sound_eq e ρ hρ
    exact ⟨by simp only [eval, h1], M.fst_mem P⟩
  | .congSnd e => fun ρ hρ => by
    obtain ⟨h1, P⟩ := sound_eq e ρ hρ
    refine ⟨by simp only [eval, h1], ?_⟩
    rw [eval_inst]; exact M.snd_mem P
  | .conv e _ hs => fun ρ hρ =>
    ⟨(sound_eq e ρ hρ).1, sound_sub hs ρ hρ _ (sound_eq e ρ hρ).2⟩

theorem sound_sub {Γ a b} (h : Sub Γ a b) :
    ∀ ρ, M.Env Γ ρ → ∀ z, M.Mem z (M.eval a ρ) → M.Mem z (M.eval b ρ) :=
  match h with
  | .eq e => fun ρ hρ _ hz => (sound_eq e ρ hρ).1 ▸ hz
  | .trans h1 h2 => fun ρ hρ z hz => sound_sub h2 ρ hρ z (sound_sub h1 ρ hρ z hz)
  | .level hij => fun _ _ _ hz => M.U_cumul hij hz
  | .pi e s => fun ρ hρ f hf => by
    simp only [eval] at hf ⊢
    rw [← (sound_eq e ρ hρ).1]
    exact M.pi_sub (fun x hx => sound_sub s _ (hρ.cons M hx)) f hf
  | .sigma s1 s2 => fun ρ hρ p hp =>
    M.sig_sub (sound_sub s1 ρ hρ) (fun _ hx => sound_sub s2 _ (hρ.cons M hx)) p hp
end

/-! ### Step 3: consistency, relative to a model -/

include M in
theorem consistency_of_model : ¬ ∃ t, HasType [] t falsum := by
  rintro ⟨t, h⟩
  obtain ⟨e, he, hempty⟩ := M.empty
  have ht := sound_ty M h (fun _ => M.star) (by intro n a h; simp [lookup] at h)
  simp only [falsum, eval] at ht
  exact hempty _ (M.app_mem ht he)

end Model

/-- Consistency holds as soon as the model interface is inhabited. -/
theorem consistency_of_nonempty_model (h : Nonempty Model) : ¬ ∃ t, HasType [] t falsum :=
  h.elim Model.consistency_of_model
end DeduKt.Kernel
