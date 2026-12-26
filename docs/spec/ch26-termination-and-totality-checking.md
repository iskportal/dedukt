# Chapter 26: Termination and Totality Checking

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Logic, Proofs, and Symbolic Computation
```

## Separation of `@pure
 and `@total``

DeduKt strictly separates effect purity from termination:

(dk-rule-term-sep-001)=
- `[TERM-SEP-001]` `@pure` forbids observable side effects (I/O, external mutation, nondeterminism) but permits general recursion and potential non-termination.

(dk-rule-term-sep-002)=
- `[TERM-SEP-002]` `@total` requires **both** `@pure` and a static termination proof: the function MUST neither diverge nor throw uncaught recoverable `Throwable` exceptions on any well-typed input.

(dk-rule-term-prof-001)=
- `[TERM-PROF-001]` **Profile availability of `@total`:** Structural `@total` checking is supported in `Core` (enabling compile-time evaluation and type-level conversion) and is mandatory in `Proof` for all kernel proof terms.

## Structural Recursion and Well-Founded Measures

(dk-rule-term-chk-001)=
- `[TERM-CHK-001]` A recursive `@total` function passes termination checking if either:
- **Structural descent:** At least one inductive parameter $x$ (optionally designated via \texttt{@decreasing\{x\}}) is strictly a structural subterm of the input parameter on every recursive call (including across mutually recursive cycles via lexicographic order).
- **Well-founded measure:** The function supplies a \texttt{@decreasing\{measure\}} expression of type `Nat` (or any type with a `WellFounded` witness) together with a proof that each recursive call strictly decreases the measure.

(dk-rule-term-chk-002)=
- `[TERM-CHK-002]` Any `@total` function that calls a non-`@total` function, performs unbounded `while` looping without a variant proof, or throws an uncaught exception MUST be rejected with `E6002`.

(dk-rule-term-chk-003)=
- `[TERM-CHK-003]` **Mutual and well-founded recursion obligations:** For a mutually recursive clique $\{f_1, \dots, f_m\}$ of `@total` functions, every cycle in the call graph MUST exhibit a strict lexicographic descent on designated inductive arguments (size-change termination). For \texttt{@decreasing\{measure\}} with relation $R$, the author MUST supply (a) a proof `wf : WellFounded<R>` (automatic for standard `<` on `Nat`), and (b) at every recursive call site, a proof term establishing $R(\mathrm{measure}(\bar{a}_{\text{rec}}), \mathrm{measure}(\bar{a}_{\text{in}}))$.

(dk-rule-term-exn-001)=
- `[TERM-EXN-001]` **Handling throwing primitives in `@total` functions:** Potentially throwing primitive operations (such as checked fixed-width `+`/`*`, integer division `/`, or unchecked indexing `a[i]`) are FORBIDDEN in `@total` functions unless either (a) replaced by total counterparts (`checkedDiv` returning `Option`, proof-indexed \texttt{a.get\{i, h : i < a.length\{\}\}}, or `wrappingAdd`), or (b) enclosed in an exhaustive \texttt{try \{ ... \} catch (_ : Throwable) \{ ... \}} block that handles all recoverable `Throwable` exceptions without re-throwing. Unrecoverable machine/VM faults (e.g., `OutOfMemoryError`, `StackOverflowError`) are classified as `FatalError` (NOT subtypes of `Throwable`); `@total` guarantees mathematical termination modulo finite machine resources.
