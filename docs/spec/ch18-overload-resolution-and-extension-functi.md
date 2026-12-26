# Chapter 18: Overload Resolution and Extension Functions (UFCS)

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Expressions, Functions, and Control Flow
```

DeduKt supports Kotlin-style Uniform Function Call Syntax (UFCS) via right-glued `.name` and deterministic overload resolution.

## Candidate Collection

For a call \texttt{r.f<TArgs>\{args\}} (with receiver `r` of static type $R$) or unqualified call \texttt{f<TArgs>\{args\}}:
- **Tier 1 (Direct Members):** Public callable members named `f` declared on $R$ or inherited into $R$.
- **Tier 2 (Lexical Extensions):** Functions named `f` in the current lexical scope whose leftmost parameter has type $P_0$ with $R \mathrel{<:} P_0$.
- **Tier 3 (Imported Extensions):** Functions named `f` brought into scope via `using` whose leftmost parameter satisfies $R \mathrel{<:} P_0$.

## Normative Overload Resolution Algorithm

(dk-rule-ovl-res-001)=
- `[OVL-RES-001]` **Member-before-extension precedence:** If Tier 1 contains at least one applicable candidate, Tiers 2 and 3 are NOT consulted. Similarly, if Tier 2 contains an applicable candidate, Tier 3 is NOT consulted.

(dk-rule-ovl-res-002)=
- `[OVL-RES-002]` **Functions-before-properties:** If a receiver has both a member function `f : (A) -> B` and a function-typed field `f`, the direct member function takes precedence when invoked with \texttt{\{...\}}.

(dk-rule-ovl-res-003)=
- `[OVL-RES-003]` **Applicability filtering:** A candidate is applicable if its arity, named argument labels, generic parameter count, property constraints (`::`), and argument types check under bidirectional typing (Chapter `§ch:type-system`).

(dk-rule-ovl-res-004)=
- `[OVL-RES-004]` **Most-Specific Candidate (MSC):** Among applicable candidates in the winning tier, candidate $C_1$ is strictly more specific than $C_2$ if every parameter type of $C_1$ is a subtype of the corresponding parameter type of $C_2$ (after substituting inferred type arguments) and $C_1$ is non-generic while $C_2$ is generic (or at least one parameter is a strict subtype). Return types do NOT participate in overload uniqueness except during notation elaboration (Chapter `§ch:elaboration`).

(dk-rule-ovl-res-005)=
- `[OVL-RES-005]` If zero candidates are applicable, compilation fails (`E4030`); if no unique MSC exists, compilation fails with an ambiguous-overload error (`E4031`).

(dk-rule-ovl-res-006)=
- `[OVL-RES-006]` **Shared resolution kernel:** Both ordinary calls (Chapter `§ch:overload`) and desugared notation operator nodes (Chapter `§ch:elaboration`) MUST invoke the same normative function $\mathrm{ResolveCall}(\text{candidates}, \text{args}, E_{\text{opt}})$, ensuring identical applicability, constraint, witness, and MSC rules across surface syntax and canonical calls.

(dk-rule-ovl-res-007)=
- `[OVL-RES-007]` $E_{\text{opt}}$ is used only as in `[GEN-INST-001]` step 3 to complete a candidate's instantiation. It MUST NOT turn an ambiguous call into an unambiguous one, nor influence the most-specific ranking. The only exception is notation elaboration (`[OVL-RES-004]`, Chapter `§ch:elaboration`). Effect sets take part in applicability through subtyping: a candidate requiring a pure function parameter is inapplicable to an impure argument.
