/-! DeduKt-CIC, the Π/Σ/unit/universe part, [KERN-*]. Definitions are complete for this part;
    inductive families, δ and quotation are NOT encoded here. Every theorem with `sorry` is UNPROVED. -/
namespace DeduKt.Kernel

inductive Sort' where
  | prop
  | type (level : Nat)
  deriving DecidableEq

inductive Tm where
  | var (n : Nat)
  | sort (s : Sort')
  | pi (a b : Tm)
  | lam (a t : Tm)
  | app (f a : Tm)
  | sigma (a b : Tm)
  | pair (ty t u : Tm)
  | fst (p : Tm)
  | snd (p : Tm)
  | unit
  | star

def upr (r : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n+1 => r n + 1

def rename (r : Nat → Nat) : Tm → Tm
  | .var n => .var (r n)
  | .sort s => .sort s
  | .pi a b => .pi (rename r a) (rename (upr r) b)
  | .lam a t => .lam (rename r a) (rename (upr r) t)
  | .app f a => .app (rename r f) (rename r a)
  | .sigma a b => .sigma (rename r a) (rename (upr r) b)
  | .pair s t u => .pair (rename r s) (rename r t) (rename r u)
  | .fst p => .fst (rename r p)
  | .snd p => .snd (rename r p)
  | .unit => .unit
  | .star => .star

def up (s : Nat → Tm) : Nat → Tm
  | 0 => .var 0
  | n+1 => rename Nat.succ (s n)

def subst (s : Nat → Tm) : Tm → Tm
  | .var n => s n
  | .sort k => .sort k
  | .pi a b => .pi (subst s a) (subst (up s) b)
  | .lam a t => .lam (subst s a) (subst (up s) t)
  | .app f a => .app (subst s f) (subst s a)
  | .sigma a b => .sigma (subst s a) (subst (up s) b)
  | .pair k t u => .pair (subst s k) (subst s t) (subst s u)
  | .fst p => .fst (subst s p)
  | .snd p => .snd (subst s p)
  | .unit => .unit
  | .star => .star

def inst (u : Tm) : Tm → Tm :=
  subst fun
    | 0 => u
    | n+1 => .var n

def sortOfPi : Sort' → Sort' → Sort'
  | _, .prop => .prop
  | .prop, .type j => .type j
  | .type i, .type j => .type (max i j)

def sortOfSigma : Sort' → Sort' → Sort'
  | .prop, .prop => .prop
  | .prop, .type j => .type j
  | .type i, .prop => .type i
  | .type i, .type j => .type (max i j)

def axiomSort : Sort' → Sort'
  | .prop => .type 0
  | .type i => .type (i+1)

abbrev Ctx := List Tm

def lookup : Ctx → Nat → Option Tm
  | [], _ => none
  | a :: _, 0 => some (rename Nat.succ a)
  | _ :: Γ, n+1 => (lookup Γ n).map (rename Nat.succ)

mutual
inductive HasType : Ctx → Tm → Tm → Prop where
  | var {Γ n a} : lookup Γ n = some a → HasType Γ (.var n) a
  | sort {Γ s} : HasType Γ (.sort s) (.sort (axiomSort s))
  | pi {Γ a b s t} : HasType Γ a (.sort s) → HasType (a :: Γ) b (.sort t) →
      HasType Γ (.pi a b) (.sort (sortOfPi s t))
  | lam {Γ a b t s} : HasType Γ (.pi a b) (.sort s) → HasType (a :: Γ) t b →
      HasType Γ (.lam a t) (.pi a b)
  | app {Γ f x a b} : HasType Γ f (.pi a b) → HasType Γ x a → HasType Γ (.app f x) (inst x b)
  | sigma {Γ a b s t} : HasType Γ a (.sort s) → HasType (a :: Γ) b (.sort t) →
      HasType Γ (.sigma a b) (.sort (sortOfSigma s t))
  | pair {Γ a b t u s} : HasType Γ (.sigma a b) (.sort s) → HasType Γ t a →
      HasType Γ u (inst t b) → HasType Γ (.pair (.sigma a b) t u) (.sigma a b)
  | fst {Γ p a b} : HasType Γ p (.sigma a b) → HasType Γ (.fst p) a
  | snd {Γ p a b} : HasType Γ p (.sigma a b) → HasType Γ (.snd p) (inst (.fst p) b)
  | unit {Γ} : HasType Γ .unit (.sort (.type 0))
  | star {Γ} : HasType Γ .star .unit
  | conv {Γ t a b s} : HasType Γ t a → HasType Γ b (.sort s) → Sub Γ a b → HasType Γ t b

/-- Typed definitional equality, including proof irrelevance and η. -/
inductive Eq' : Ctx → Tm → Tm → Tm → Prop where
  | refl {Γ t a} : HasType Γ t a → Eq' Γ t t a
  | symm {Γ t u a} : Eq' Γ t u a → Eq' Γ u t a
  | trans {Γ t u v a} : Eq' Γ t u a → Eq' Γ u v a → Eq' Γ t v a
  | beta {Γ a b t x} : HasType (a :: Γ) t b → HasType Γ x a →
      Eq' Γ (.app (.lam a t) x) (inst x t) (inst x b)
  | fstβ {Γ a b t u} : HasType Γ (.pair (.sigma a b) t u) (.sigma a b) →
      Eq' Γ (.fst (.pair (.sigma a b) t u)) t a
  | sndβ {Γ a b t u} : HasType Γ (.pair (.sigma a b) t u) (.sigma a b) →
      Eq' Γ (.snd (.pair (.sigma a b) t u)) u (inst t b)
  | etaPi {Γ f a b} : HasType Γ f (.pi a b) →
      Eq' Γ f (.lam a (.app (rename Nat.succ f) (.var 0))) (.pi a b)
  | etaSigma {Γ p a b} : HasType Γ p (.sigma a b) →
      Eq' Γ p (.pair (.sigma a b) (.fst p) (.snd p)) (.sigma a b)
  | etaUnit {Γ t} : HasType Γ t .unit → Eq' Γ t .star .unit
  | irrel {Γ p q P} : HasType Γ P (.sort .prop) → HasType Γ p P → HasType Γ q P → Eq' Γ p q P
  | congPi {Γ a a' b b' s t} : Eq' Γ a a' (.sort s) → Eq' (a :: Γ) b b' (.sort t) →
      Eq' Γ (.pi a b) (.pi a' b') (.sort (sortOfPi s t))
  | congSigma {Γ a a' b b' s t} : Eq' Γ a a' (.sort s) → Eq' (a :: Γ) b b' (.sort t) →
      Eq' Γ (.sigma a b) (.sigma a' b') (.sort (sortOfSigma s t))
  | congLam {Γ a b t t' s} : HasType Γ a (.sort s) → Eq' (a :: Γ) t t' b →
      Eq' Γ (.lam a t) (.lam a t') (.pi a b)
  | congApp {Γ f f' x x' a b} : Eq' Γ f f' (.pi a b) → Eq' Γ x x' a →
      Eq' Γ (.app f x) (.app f' x') (inst x b)
  | congPair {Γ a b t t' u u' s} : HasType (a :: Γ) b (.sort s) → Eq' Γ t t' a → Eq' Γ u u' (inst t b) →
      Eq' Γ (.pair (.sigma a b) t u) (.pair (.sigma a b) t' u') (.sigma a b)
  | congFst {Γ p q a b} : Eq' Γ p q (.sigma a b) → Eq' Γ (.fst p) (.fst q) a
  | congSnd {Γ p q a b} : Eq' Γ p q (.sigma a b) → Eq' Γ (.snd p) (.snd q) (inst (.fst p) b)
  | conv {Γ t u a b s} : Eq' Γ t u a → HasType Γ b (.sort s) → Sub Γ a b → Eq' Γ t u b

/-- Cumulativity, [KERN-CUM-001]. -/
inductive Sub : Ctx → Tm → Tm → Prop where
  | eq {Γ a b s} : Eq' Γ a b (.sort s) → Sub Γ a b
  | trans {Γ a b c} : Sub Γ a b → Sub Γ b c → Sub Γ a c
  | level {Γ i j} : i ≤ j → Sub Γ (.sort (.type i)) (.sort (.type j))
  | pi {Γ a a' b b' s} : Eq' Γ a a' (.sort s) → Sub (a :: Γ) b b' → Sub Γ (.pi a b) (.pi a' b')
  | sigma {Γ a a' b b'} : Sub Γ a a' → Sub (a :: Γ) b b' → Sub Γ (.sigma a b) (.sigma a' b')
end

/-! ### Renaming and substitution algebra -/

theorem upr_comp (r r' : Nat → Nat) : (fun n => upr r (upr r' n)) = upr (fun n => r (r' n)) := by
  funext n; cases n <;> rfl

theorem rename_comp (t : Tm) : ∀ r r', rename r (rename r' t) = rename (fun n => r (r' n)) t := by
  induction t <;> intro r r' <;> simp [rename, upr_comp, *]

theorem up_upr (s : Nat → Tm) (r : Nat → Nat) : (fun n => up s (upr r n)) = up (fun n => s (r n)) := by
  funext n; cases n <;> rfl

theorem subst_rename (t : Tm) : ∀ s r, subst s (rename r t) = subst (fun n => s (r n)) t := by
  induction t <;> intro s r <;> simp [rename, subst, up_upr, *]

theorem rename_up (r : Nat → Nat) (s : Nat → Tm) :
    (fun n => rename (upr r) (up s n)) = up (fun n => rename r (s n)) := by
  funext n; cases n with
  | zero => rfl
  | succ n => simp only [up, rename_comp]; rfl

theorem rename_subst (t : Tm) : ∀ r s, rename r (subst s t) = subst (fun n => rename r (s n)) t := by
  induction t <;> intro r s <;> simp [rename, subst, rename_up, *]

theorem subst_up (s s' : Nat → Tm) :
    (fun n => subst (up s) (up s' n)) = up (fun n => subst s (s' n)) := by
  funext n; cases n with
  | zero => rfl
  | succ n => simp only [up, subst_rename, rename_subst]

theorem subst_comp (t : Tm) : ∀ s s', subst s (subst s' t) = subst (fun n => subst s (s' n)) t := by
  induction t <;> intro s s' <;> simp [subst, subst_up, *]

theorem up_var : up .var = .var := by
  funext n; cases n <;> rfl

theorem subst_id (t : Tm) : subst .var t = t := by
  induction t <;> simp [subst, up_var, *]

theorem rename_inst (r : Nat → Nat) (u b : Tm) :
    rename r (inst u b) = inst (rename r u) (rename (upr r) b) := by
  unfold inst
  rw [rename_subst, subst_rename]
  congr 1; funext n; cases n <;> rfl

theorem subst_inst (s : Nat → Tm) (u b : Tm) :
    subst s (inst u b) = inst (subst s u) (subst (up s) b) := by
  unfold inst
  rw [subst_comp, subst_comp]
  congr 1; funext n; cases n with
  | zero => rfl
  | succ n =>
    show s n = subst _ (rename Nat.succ (s n))
    rw [subst_rename]; exact (subst_id _).symm

theorem rename_upr_succ (r : Nat → Nat) (t : Tm) :
    rename (upr r) (rename Nat.succ t) = rename Nat.succ (rename r t) := by
  simp only [rename_comp]; rfl

theorem subst_up_succ (s : Nat → Tm) (t : Tm) :
    subst (up s) (rename Nat.succ t) = rename Nat.succ (subst s t) := by
  rw [subst_rename, rename_subst]; rfl

/-! ### Typed renamings -/

def Ren (r : Nat → Nat) (Γ Δ : Ctx) : Prop :=
  ∀ n a, lookup Γ n = some a → lookup Δ (r n) = some (rename r a)

theorem Ren.up {r Γ Δ} (h : Ren r Γ Δ) (a : Tm) : Ren (upr r) (a :: Γ) (rename r a :: Δ) := by
  intro n c hc
  cases n with
  | zero =>
    simp only [lookup, Option.some.injEq] at hc; subst hc
    simp only [upr, lookup, rename_upr_succ]
  | succ n =>
    simp only [lookup, Option.map_eq_some_iff] at hc
    obtain ⟨d, hd, rfl⟩ := hc
    simp only [upr, lookup, h n d hd, Option.map_some, rename_upr_succ]

theorem Ren.succ (Γ : Ctx) (b : Tm) : Ren Nat.succ Γ (b :: Γ) := by
  intro n a h
  simp only [lookup, h, Option.map_some]

mutual
theorem HasType.ren {Γ t a} (h : HasType Γ t a) {Δ r} (hr : Ren r Γ Δ) :
    HasType Δ (rename r t) (rename r a) :=
  match h with
  | .var h => .var (hr _ _ h)
  | .sort => .sort
  | .pi ha hb => .pi (ha.ren hr) (hb.ren (hr.up _))
  | .lam hp ht => .lam (hp.ren hr) (ht.ren (hr.up _))
  | .app hf hx => by rw [rename_inst]; exact .app (hf.ren hr) (hx.ren hr)
  | .sigma ha hb => .sigma (ha.ren hr) (hb.ren (hr.up _))
  | .pair hs ht hu => .pair (hs.ren hr) (ht.ren hr) (by rw [← rename_inst]; exact hu.ren hr)
  | .fst hp => .fst (hp.ren hr)
  | .snd hp => by rw [rename_inst]; exact .snd (hp.ren hr)
  | .unit => .unit
  | .star => .star
  | .conv ht hb hs => .conv (ht.ren hr) (hb.ren hr) (hs.ren hr)

theorem Eq'.ren {Γ t u a} (h : Eq' Γ t u a) {Δ r} (hr : Ren r Γ Δ) :
    Eq' Δ (rename r t) (rename r u) (rename r a) :=
  match h with
  | .refl ht => .refl (ht.ren hr)
  | .symm e => .symm (e.ren hr)
  | .trans e f => .trans (e.ren hr) (f.ren hr)
  | .beta ht hx => by
    rw [rename_inst, rename_inst]; exact .beta (ht.ren (hr.up _)) (hx.ren hr)
  | .fstβ hp => .fstβ (hp.ren hr)
  | .sndβ hp => by rw [rename_inst]; exact .sndβ (hp.ren hr)
  | .etaPi hf => by
    simp only [rename, upr, rename_upr_succ]; exact .etaPi (hf.ren hr)
  | .etaSigma hp => .etaSigma (hp.ren hr)
  | .etaUnit ht => .etaUnit (ht.ren hr)
  | .irrel hP hp hq => .irrel (hP.ren hr) (hp.ren hr) (hq.ren hr)
  | .congPi e f => .congPi (e.ren hr) (f.ren (hr.up _))
  | .congSigma e f => .congSigma (e.ren hr) (f.ren (hr.up _))
  | .congLam h e => .congLam (h.ren hr) (e.ren (hr.up _))
  | .congApp e f => by rw [rename_inst]; exact .congApp (e.ren hr) (f.ren hr)
  | .congPair h e f => .congPair (h.ren (hr.up _)) (e.ren hr) (by rw [← rename_inst]; exact f.ren hr)
  | .congFst e => .congFst (e.ren hr)
  | .congSnd e => by rw [rename_inst]; exact .congSnd (e.ren hr)
  | .conv e hb hs => .conv (e.ren hr) (hb.ren hr) (hs.ren hr)

theorem Sub.ren {Γ a b} (h : Sub Γ a b) {Δ r} (hr : Ren r Γ Δ) :
    Sub Δ (rename r a) (rename r b) :=
  match h with
  | .eq e => .eq (e.ren hr)
  | .trans s t => .trans (s.ren hr) (t.ren hr)
  | .level h => .level h
  | .pi e s => .pi (e.ren hr) (s.ren (hr.up _))
  | .sigma s t => .sigma (s.ren hr) (t.ren (hr.up _))
end

/-! ### Typed substitutions -/

def Sbst (s : Nat → Tm) (Γ Δ : Ctx) : Prop :=
  ∀ n a, lookup Γ n = some a → HasType Δ (s n) (subst s a)

theorem Sbst.up {s Γ Δ} (h : Sbst s Γ Δ) (a : Tm) : Sbst (up s) (a :: Γ) (subst s a :: Δ) := by
  intro n c hc
  cases n with
  | zero =>
    simp only [lookup, Option.some.injEq] at hc; subst hc
    rw [subst_up_succ]; exact .var rfl
  | succ n =>
    simp only [lookup, Option.map_eq_some_iff] at hc
    obtain ⟨d, hd, rfl⟩ := hc
    rw [subst_up_succ]; exact (h n d hd).ren (Ren.succ _ _)

mutual
theorem HasType.sbst {Γ t a} (h : HasType Γ t a) {Δ s} (hs : Sbst s Γ Δ) :
    HasType Δ (subst s t) (subst s a) :=
  match h with
  | .var h => hs _ _ h
  | .sort => .sort
  | .pi ha hb => .pi (ha.sbst hs) (hb.sbst (hs.up _))
  | .lam hp ht => .lam (hp.sbst hs) (ht.sbst (hs.up _))
  | .app hf hx => by rw [subst_inst]; exact .app (hf.sbst hs) (hx.sbst hs)
  | .sigma ha hb => .sigma (ha.sbst hs) (hb.sbst (hs.up _))
  | .pair hk ht hu => .pair (hk.sbst hs) (ht.sbst hs) (by rw [← subst_inst]; exact hu.sbst hs)
  | .fst hp => .fst (hp.sbst hs)
  | .snd hp => by rw [subst_inst]; exact .snd (hp.sbst hs)
  | .unit => .unit
  | .star => .star
  | .conv ht hb hc => .conv (ht.sbst hs) (hb.sbst hs) (hc.sbst hs)

theorem Eq'.sbst {Γ t u a} (h : Eq' Γ t u a) {Δ s} (hs : Sbst s Γ Δ) :
    Eq' Δ (subst s t) (subst s u) (subst s a) :=
  match h with
  | .refl ht => .refl (ht.sbst hs)
  | .symm e => .symm (e.sbst hs)
  | .trans e f => .trans (e.sbst hs) (f.sbst hs)
  | .beta ht hx => by
    rw [subst_inst, subst_inst]; exact .beta (ht.sbst (hs.up _)) (hx.sbst hs)
  | .fstβ hp => .fstβ (hp.sbst hs)
  | .sndβ hp => by rw [subst_inst]; exact .sndβ (hp.sbst hs)
  | .etaPi hf => by
    simp only [subst, up, subst_up_succ]; exact .etaPi (hf.sbst hs)
  | .etaSigma hp => .etaSigma (hp.sbst hs)
  | .etaUnit ht => .etaUnit (ht.sbst hs)
  | .irrel hP hp hq => .irrel (hP.sbst hs) (hp.sbst hs) (hq.sbst hs)
  | .congPi e f => .congPi (e.sbst hs) (f.sbst (hs.up _))
  | .congSigma e f => .congSigma (e.sbst hs) (f.sbst (hs.up _))
  | .congLam h e => .congLam (h.sbst hs) (e.sbst (hs.up _))
  | .congApp e f => by rw [subst_inst]; exact .congApp (e.sbst hs) (f.sbst hs)
  | .congPair h e f => .congPair (h.sbst (hs.up _)) (e.sbst hs) (by rw [← subst_inst]; exact f.sbst hs)
  | .congFst e => .congFst (e.sbst hs)
  | .congSnd e => by rw [subst_inst]; exact .congSnd (e.sbst hs)
  | .conv e hb hc => .conv (e.sbst hs) (hb.sbst hs) (hc.sbst hs)

theorem Sub.sbst {Γ a b} (h : Sub Γ a b) {Δ s} (hs : Sbst s Γ Δ) :
    Sub Δ (subst s a) (subst s b) :=
  match h with
  | .eq e => .eq (e.sbst hs)
  | .trans c d => .trans (c.sbst hs) (d.sbst hs)
  | .level h => .level h
  | .pi e c => .pi (e.sbst hs) (c.sbst (hs.up _))
  | .sigma c d => .sigma (c.sbst hs) (d.sbst (hs.up _))
end

/-- OBLIGATION O-KERN-WEAK. -/
theorem weakening {Γ t a b s} : HasType Γ t a → HasType Γ b (.sort s) →
    HasType (b :: Γ) (rename Nat.succ t) (rename Nat.succ a) :=
  fun h _ => h.ren (Ren.succ Γ b)

/-- OBLIGATION O-KERN-SUBST. -/
theorem substitution {Γ t a u b} : HasType (a :: Γ) t b → HasType Γ u a →
    HasType Γ (inst u t) (inst u b) := fun ht hu => by
  refine ht.sbst (Δ := Γ) ?_
  intro n c hc
  cases n with
  | zero =>
    simp only [lookup, Option.some.injEq] at hc; subst hc
    rw [subst_rename]; exact (subst_id a).symm ▸ hu
  | succ n =>
    simp only [lookup, Option.map_eq_some_iff] at hc
    obtain ⟨d, hd, rfl⟩ := hc
    rw [subst_rename]; exact (subst_id d).symm ▸ .var hd

/-! ### Validity -/

inductive WfCtx : Ctx → Prop where
  | nil : WfCtx []
  | cons {Γ a s} : WfCtx Γ → HasType Γ a (.sort s) → WfCtx (a :: Γ)

theorem lookup_sort {Γ} (w : WfCtx Γ) : ∀ n c, lookup Γ n = some c → ∃ s, HasType Γ c (.sort s) := by
  induction w with
  | nil => intro n c h; simp [lookup] at h
  | @cons Γ a s _ ha ih =>
    intro n c h
    cases n with
    | zero =>
      simp only [lookup, Option.some.injEq] at h; subst h
      exact ⟨s, ha.ren (Ren.succ Γ a)⟩
    | succ n =>
      simp only [lookup, Option.map_eq_some_iff] at h
      obtain ⟨d, hd, rfl⟩ := h
      obtain ⟨s', hs'⟩ := ih n d hd
      exact ⟨s', hs'.ren (Ren.succ Γ a)⟩

theorem pi_gen' {Γ M T} (h : HasType Γ M T) : ∀ a b, M = .pi a b →
    ∃ s t, HasType Γ a (.sort s) ∧ HasType (a :: Γ) b (.sort t) :=
  match h with
  | .pi h1 h2 => fun _ _ e => by cases e; exact ⟨_, _, h1, h2⟩
  | .conv h _ _ => pi_gen' h
  | .var .. | .sort | .lam .. | .app .. | .sigma .. | .pair .. | .fst .. | .snd .. | .unit | .star =>
    fun _ _ e => nomatch e

theorem sigma_gen' {Γ M T} (h : HasType Γ M T) : ∀ a b, M = .sigma a b →
    ∃ s t, HasType Γ a (.sort s) ∧ HasType (a :: Γ) b (.sort t) :=
  match h with
  | .sigma h1 h2 => fun _ _ e => by cases e; exact ⟨_, _, h1, h2⟩
  | .conv h _ _ => sigma_gen' h
  | .var .. | .sort | .pi .. | .lam .. | .app .. | .pair .. | .fst .. | .snd .. | .unit | .star =>
    fun _ _ e => nomatch e

theorem pair_gen' {Γ M T} (h : HasType Γ M T) : ∀ a b t u, M = .pair (.sigma a b) t u →
    HasType Γ t a ∧ HasType Γ u (inst t b) :=
  match h with
  | .pair _ h1 h2 => fun _ _ _ _ e => by cases e; exact ⟨h1, h2⟩
  | .conv h _ _ => pair_gen' h
  | .var .. | .sort | .pi .. | .lam .. | .app .. | .sigma .. | .fst .. | .snd .. | .unit | .star =>
    fun _ _ _ _ e => nomatch e

theorem type_correct {Γ t a} (h : HasType Γ t a) : WfCtx Γ → ∃ s, HasType Γ a (.sort s) :=
  match h with
  | .var h => fun w => lookup_sort w _ _ h
  | .sort => fun _ => ⟨_, .sort⟩
  | .pi .. => fun _ => ⟨_, .sort⟩
  | .lam h _ => fun _ => ⟨_, h⟩
  | .app f x => fun w => by
    obtain ⟨_, hpi⟩ := type_correct f w
    obtain ⟨_, t, _, hb⟩ := pi_gen' hpi _ _ rfl
    exact ⟨t, substitution hb x⟩
  | .sigma .. => fun _ => ⟨_, .sort⟩
  | .pair h _ _ => fun _ => ⟨_, h⟩
  | .fst p => fun w => by
    obtain ⟨_, hs⟩ := type_correct p w
    obtain ⟨s, _, ha, _⟩ := sigma_gen' hs _ _ rfl
    exact ⟨s, ha⟩
  | .snd p => fun w => by
    obtain ⟨_, hs⟩ := type_correct p w
    obtain ⟨_, t, _, hb⟩ := sigma_gen' hs _ _ rfl
    exact ⟨t, substitution hb (.fst p)⟩
  | .unit => fun _ => ⟨_, .sort⟩
  | .star => fun _ => ⟨_, .unit⟩
  | .conv _ hb _ => fun _ => ⟨_, hb⟩

theorem ctx_conv {Γ a a' t b s} (h : HasType (a :: Γ) t b) (e : Eq' Γ a a' (.sort s))
    (ha : HasType Γ a (.sort s)) : HasType (a' :: Γ) t b := by
  have hs : Sbst Tm.var (a :: Γ) (a' :: Γ) := by
    intro n c hc
    rw [subst_id]
    cases n with
    | zero =>
      simp only [lookup, Option.some.injEq] at hc; subst hc
      exact .conv (.var rfl) (ha.ren (Ren.succ Γ a')) (.eq ((Eq'.symm e).ren (Ren.succ Γ a')))
    | succ n => exact .var hc
  have := h.sbst hs
  rwa [subst_id, subst_id] at this

/-- Instances of a type at definitionally equal arguments are equal; derived from `beta`. -/
theorem inst_cong {Γ a b x x' s s'} (hb : HasType (a :: Γ) b (.sort s))
    (ha : HasType Γ a (.sort s')) (hx : HasType Γ x a) (hx' : HasType Γ x' a)
    (e : Eq' Γ x x' a) : Eq' Γ (inst x b) (inst x' b) (.sort s) :=
  have hlam : HasType Γ (.lam a b) (.pi a (.sort s)) := .lam (.pi ha .sort) hb
  .trans (.symm (.beta hb hx)) (.trans (.congApp (.refl hlam) e) (.beta hb hx'))

theorem inst_var0 (b : Tm) : inst (.var 0) (rename (upr Nat.succ) b) = b := by
  unfold inst
  rw [subst_rename]
  refine Eq.trans (congrArg (subst · b) ?_) (subst_id b)
  funext n; cases n <;> rfl

theorem eq_valid {Γ t u a} (h : Eq' Γ t u a) : WfCtx Γ → HasType Γ t a ∧ HasType Γ u a :=
  match h with
  | .refl h => fun _ => ⟨h, h⟩
  | .symm e => fun w => ⟨(eq_valid e w).2, (eq_valid e w).1⟩
  | .trans e f => fun w => ⟨(eq_valid e w).1, (eq_valid f w).2⟩
  | .beta ht hx => fun w => by
    obtain ⟨_, ha⟩ := type_correct hx w
    obtain ⟨_, hb⟩ := type_correct ht (w.cons ha)
    exact ⟨.app (.lam (.pi ha hb) ht) hx, substitution ht hx⟩
  | .fstβ h => fun _ => ⟨.fst h, (pair_gen' h _ _ _ _ rfl).1⟩
  | .sndβ h => fun w => by
    obtain ⟨ht, hu⟩ := pair_gen' h _ _ _ _ rfl
    obtain ⟨_, hs⟩ := type_correct h w
    obtain ⟨_, _, ha, hb⟩ := sigma_gen' hs _ _ rfl
    exact ⟨.conv (.snd h) (substitution hb ht) (.eq (inst_cong hb ha (.fst h) ht (.fstβ h))), hu⟩
  | .etaPi (a := a) (b := b) hf => fun w => by
    obtain ⟨_, hpi⟩ := type_correct hf w
    have happ := HasType.app (hf.ren (Ren.succ _ a)) (.var (n := 0) rfl)
    rw [inst_var0] at happ
    exact ⟨hf, .lam hpi happ⟩
  | .etaSigma hp => fun w => by
    obtain ⟨_, hs⟩ := type_correct hp w
    exact ⟨hp, .pair hs (.fst hp) (.snd hp)⟩
  | .etaUnit h => fun _ => ⟨h, .star⟩
  | .irrel _ hp hq => fun _ => ⟨hp, hq⟩
  | .congPi e f => fun w => by
    obtain ⟨ha, ha'⟩ := eq_valid e w
    obtain ⟨hb, hb'⟩ := eq_valid f (w.cons ha)
    exact ⟨.pi ha hb, .pi ha' (ctx_conv hb' e ha)⟩
  | .congSigma e f => fun w => by
    obtain ⟨ha, ha'⟩ := eq_valid e w
    obtain ⟨hb, hb'⟩ := eq_valid f (w.cons ha)
    exact ⟨.sigma ha hb, .sigma ha' (ctx_conv hb' e ha)⟩
  | .congLam ha e => fun w => by
    obtain ⟨ht, ht'⟩ := eq_valid e (w.cons ha)
    obtain ⟨_, hb⟩ := type_correct ht (w.cons ha)
    exact ⟨.lam (.pi ha hb) ht, .lam (.pi ha hb) ht'⟩
  | .congApp e f => fun w => by
    obtain ⟨hf, hf'⟩ := eq_valid e w
    obtain ⟨hx, hx'⟩ := eq_valid f w
    obtain ⟨_, hpi⟩ := type_correct hf w
    obtain ⟨_, _, ha, hb⟩ := pi_gen' hpi _ _ rfl
    exact ⟨.app hf hx,
      .conv (.app hf' hx') (substitution hb hx) (.eq (.symm (inst_cong hb ha hx hx' f)))⟩
  | .congPair hb e f => fun w => by
    obtain ⟨ht, ht'⟩ := eq_valid e w
    obtain ⟨hu, hu'⟩ := eq_valid f w
    obtain ⟨_, ha⟩ := type_correct ht w
    have hs := HasType.sigma ha hb
    exact ⟨.pair hs ht hu,
      .pair hs ht' (.conv hu' (substitution hb ht') (.eq (inst_cong hb ha ht ht' e)))⟩
  | .congFst e => fun w => ⟨.fst (eq_valid e w).1, .fst (eq_valid e w).2⟩
  | .congSnd e => fun w => by
    obtain ⟨hp, hq⟩ := eq_valid e w
    obtain ⟨_, hs⟩ := type_correct hp w
    obtain ⟨_, _, ha, hb⟩ := sigma_gen' hs _ _ rfl
    exact ⟨.snd hp, .conv (.snd hq) (substitution hb (.fst hp))
      (.eq (.symm (inst_cong hb ha (.fst hp) (.fst hq) (.congFst e))))⟩
  | .conv e hb hs => fun w =>
    ⟨.conv (eq_valid e w).1 hb hs, .conv (eq_valid e w).2 hb hs⟩

/-- OBLIGATION O-KERN-SR (subject reduction, stated through definitional equality). -/
theorem eq_preserves_typing {Γ t u a} (w : WfCtx Γ) : Eq' Γ t u a →
    HasType Γ t a ∧ HasType Γ u a := fun h => eq_valid h w

/-- `Π P : Prop, P`, the empty proposition of the pure calculus. -/
def falsum : Tm := .pi (.sort .prop) (.var 0)

/-- OBLIGATION O-KERN-CONS. -/
theorem consistency : ¬ ∃ t, HasType [] t falsum := by sorry

/-- OBLIGATION O-KERN-DEC: construct a *computable* instance, without `Classical`. None exists. -/
structure Checker where
  check : Ctx → Tm → Tm → Bool
  sound : ∀ Γ t a, check Γ t a = true → HasType Γ t a
  complete : ∀ Γ t a, HasType Γ t a → check Γ t a = true

end DeduKt.Kernel
