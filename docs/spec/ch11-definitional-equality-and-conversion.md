# Chapter 11: Definitional Equality and Conversion

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Type System
```

## Reduction Rules

Definitional equality ($\Gamma \vdash t_1 \equiv t_2$) is the smallest congruence relation closed under five reduction rules:
- **$\beta$-reduction (function application):** $((x : A) \to B \coloneqq e)\{a\} \longrightarrow_\beta e[a/x]$.
- **$\delta$-reduction (definition unfolding):** replacing a transparent `@total` `@pure` constant $c \coloneqq e$ with its body $e$.
- **$\iota$-reduction (pattern matching / projection):** reducing a `when` expression on a known constructor or projecting field `.f` from a known context literal \texttt{\{ ...; f := v; ... \}}.
- **$\zeta$-reduction (local let-inlining):** substituting a local immutable binding `x := v; e` with $e[v/x]$.
- **$\eta$-equivalence (extensionality):** for functions, $f \equiv (x : A) \to B \coloneqq f\{x\}$ (when $x \notin \mathrm{FV}(f)$); for contexts, $c \equiv C\{f_1 \coloneqq c.f_1, \dots, f_k \coloneqq c.f_k\}$.

## Conversion Rule and Type-Level Computation

$$
\frac{\Gamma \vdash e \Leftarrow T_1 \quad \Gamma \vdash T_1 \equiv T_2}{\Gamma \vdash e \Leftarrow T_2}\;\textsc{(T-Conv)}
$$

Because arithmetic on `Nat` is `@total` and `@pure`, the type `Vec<Real, 2 + 1>` reduces by $\delta\iota$-reduction to `Vec<Real, 3>`, so $\Gamma \vdash `Vec<Real, 2 + 1>` \equiv `Vec<Real, 3>`$ holds definitionally without user-supplied casts.

(dk-rule-type-conv-001)=
- `[TYPE-CONV-001]` Only `@pure` and `@total` definitions MAY unfold during definitional equality checking. Mutable bindings, I/O, exceptions, and non-total recursive functions are opaque to conversion.

(dk-rule-type-conv-002)=
- `[TYPE-CONV-002]` Implementations MUST enforce a configurable reduction step limit (default at least $10^5$ steps). Conversion has three outcomes: *equal*, *unequal* and *exhausted*. *Exhausted* is reported as `E4008`, never as a type mismatch, and MUST NOT be used to discard an elaboration candidate (`[ELAB-CONV-001]`).

(dk-rule-type-conv-003)=
- `[TYPE-CONV-003]` **Cumulativity and proof-irrelevance conversion:** Conversion respects universe lifting ($\Gamma \vdash A \equiv B$ in `Type<u>` implies $\Gamma \vdash A \equiv B$ in `Type<v>` for $u \le v$) and short-circuits on `Prop`: whenever $\Gamma \vdash p_1 : P$, $\Gamma \vdash p_2 : P$, and $\Gamma \vdash P : `Prop`$, conversion immediately succeeds with $p_1 \equiv p_2$ without unfolding $p_1$ or $p_2$.
