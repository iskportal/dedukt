# Chapter 21: Normative Type-Directed Elaboration Algorithm

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Mathematical Notation and Elaboration
```

Pass 2 translates every Pass-1 `operatorChain` and `juxtaChain` into a canonical core expression with explicit function calls, type arguments, and witnesses.

(dk-rule-elab-jux-001)=
- `[ELAB-JUX-001]` A sequence of factors has no fixed meaning. The candidate interpretations are: an application of an active `Juxtapose` notation or pattern; and, where a factor is a name declared as an infix, prefix or postfix operator, the reading of that factor as the operator (`vec1 cross vec2`). Exactly one typed interpretation MUST remain: none is `E5007` (`E5004` if no juxtaposition or operator reading exists at all), several are `E5008`. Juxtaposition is not multiplication unless a declaration says so.

(dk-rule-elab-correct-001)=
- `[ELAB-CORRECT-001]` Obligation `O-ELAB-CORRECT`: elaboration is sound (an emitted term has the reported type and erases to the source tree) and complete for the declarative typing rules; together with `[ELAB-TERM-001]` and `[ELAB-AMB-001]` this gives termination and determinism.

## Algorithm Specification

Given a typing environment $\Gamma$, active notation pool $\mathcal{N}$ (collected from lexical scope and `using` contexts), expected type $E_{\text{opt}}$ (from bidirectional checking mode, or $\bot$ in synthesis mode), and a flat Pass-1 `operatorChain` $S$:
- **Step 1 — Juxtaposition Expansion (`PAR-05`):** For each `juxtaChain` $e_1\; e_2\; \cdots\; e_k$ ($k \ge 2$), form the candidate readings of `[ELAB-JUX-001]`: a virtual binary operator `JUXTA` between adjacent factors, and the operator reading of factors that name operators. A backtick node is first handled by `[PATL-TICK-002]`.
- **Step 2 — Operator-Sequence Segmentation (`PAR-02`, `PAR-10`):** For each multi-token `operatorToken+` sequence between operands $e_L$ and $e_R$ (e.g., `a ! - b`):
- Enumerate all valid splits into (zero or more postfix operators on $e_L$), exactly one infix operator (or virtual `JUXTA` if permitted), and (zero or more prefix operators on $e_R$) matching active declarations in $\mathcal{N}$.
- If zero valid splits exist, reject with `E5005`.
- **Step 3 — Precedence and Fixity Tree Construction:** Build the set $\mathcal{T}$ of all parse trees consistent with the precedence partial order $(\mathcal{P}, \prec)$ and each operator's `Fixity`:
- Higher-precedence operators bind tighter than lower-precedence operators.
- Same-precedence `InfixLeft` associates left; `InfixRight` associates right; `InfixNonAssoc` forbids unparenthesized chaining at the same precedence (`E5006`).
- Mixing `InfixLeft` and `InfixRight` at the exact same precedence without parentheses is forbidden (`E5002`).
- **Step 4 — Bottom-Up Type-Directed Pruning:** For each candidate tree $t \in \mathcal{T}$, recursively elaborate subtrees and resolve each operator node against all `Notation` candidates for its symbol in $\mathcal{N}$ whose target function checks against the elaborated operand types (and, at the root, against $E_{\text{opt}}$ if present). Discard any tree/candidate combination that fails type checking or witness resolution.

(dk-rule-elab-amb-001)=
- **Step 5 — Uniqueness and Determinism Gate (`[ELAB-AMB-001]`):**
- If exactly one canonical elaborated term remains (or one strictly most-specific overload per `[OVL-RES-004]`), emit it.
- If zero remain, report a type/notation error (`E5007`) listing the closest failed candidates.
- If two or more distinct canonical terms remain valid, elaboration MUST reject the expression with an ambiguity error (`E5008`).
  

## Elaboration Machine and Termination

### Goals and Measure

(dk-rule-elab-desugar-001)=
- `[ELAB-DESUGAR-001]` Desugarings of Section `§sec:ast-map` that depend only on the shape of the tree (`for`, subject-less `when`, `&&`, `||`, missing `else`, `local` flattening) are applied once, bottom-up, before elaboration; the result $T$ is finite. Choices that need names or types (block or context literal, binder or constant pattern, call or construction, named-argument order, auto-peeling, eta-expansion of a constructor) are made by the choice of alternative or by $\mathsf{build}$. $\mathsf{build}$ only rearranges already elaborated children and creates no new goal.

(dk-rule-elab-meas-001)=
- `[ELAB-MEAS-001]` A *subject* $S$ is a node of $T$, or a contiguous operand–operator span of an operator chain of $T$. $w(S)\in\mathbb N$ is the number of leaves of $T$ covered by $S$, and $h(S)\in\mathbb N$ the height of $S$ as a subtree (for a span, one more than the greatest height of its members). The measure is $\mu(S)=(w(S),h(S))$, ordered lexicographically.

(dk-rule-elab-alt-001)=
- `[ELAB-ALT-001]` An *alternative* $\alpha$ of a goal $(S,\Gamma,E)$ is one choice of production, operator split or candidate declaration, together with an ordered list of child subjects $S_1,\dots,S_n$. There are finitely many alternatives, $n$ is finite, and every child satisfies $\mu(S_i)<\mu(S)$: a child is a proper subtree or a proper sub-span. Recursive \textsf{Goal} transitions MUST NOT trigger unbounded re-elaboration of generated types or witnesses; total termination relies on type-checking and witness-search termination (`[PROP-WIT-005]`). Because \textsf{Recv} branches across every $r\in R_i$, implementations SHOULD memoize results keyed on $(S,\Gamma,E)$ to avoid exponential blowup on long operator chains.

### Transitions

A state is $\langle K,V\rangle$: a control stack $K$ and a stack $V$ of finite result sets. A result is a pair of canonical term and type.

$$
\begin{aligned}
\langle\mathsf{Goal}(S,\Gamma,E){:}K,\;V\rangle&\to\langle\mathsf{Alts}(S,\Gamma,E,\mathit{alts},\emptyset){:}K,\;V\rangle\\
\langle\mathsf{Alts}(\dots,\alpha{:}as,R){:}K,\;V\rangle&\to\langle\mathsf{Seq}(\alpha,1,\Gamma,\epsilon){:}\mathsf{Alts}(\dots,as,R){:}K,\;V\rangle\\
\langle\mathsf{Seq}(\alpha,i\le n,\Gamma,\rho){:}K,\;V\rangle&\to\langle\mathsf{Goal}(S_i,\Gamma_i(\rho),E_i(\rho)){:}\mathsf{Recv}(\alpha,i,\Gamma,\rho){:}K,\;V\rangle\\
\langle\mathsf{Recv}(\alpha,i,\Gamma,\rho){:}K,\;R_i{:}V\rangle&\to\langle\mathsf{Seq}(\alpha,i{+}1,\Gamma,\rho r){:}\ (\text{for each }r\in R_i)\ {:}K,\;V\rangle\\
\langle\mathsf{Seq}(\alpha,n{+}1,\Gamma,\rho){:}K,\;V\rangle&\to\langle K,\;V\text{ with }\mathsf{build}(\alpha,\rho)\text{ added to the open }\mathsf{Alts}\text{ set}\rangle\\
\langle\mathsf{Alts}(\dots,[\,],R){:}K,\;V\rangle&\to\langle K,\;R{:}V\rangle
\end{aligned}
$$

$\mathsf{build}$ applies Layer 2. Every goal returns its whole result set $R$, possibly empty; `[ELAB-AMB-001]` is applied only to the set returned by the root goal of a statement, so that a parent can disambiguate its subterms and a failing alternative is simply discarded. $\Gamma_i$ and $E_i$ are computed from earlier results by Layers 0–2.

### Layers

| Layer | Procedure | May call | Termination |
| --- | --- | --- | --- |
| 0 | $\mathrm{Conv}$ | 0 | fuel |
| 1 | $\mathrm{Witness}$ | 0, 1 | goal size decreases (`[PROP-WIT-005]`) |
| 2 | candidate filtering and `MSC` | 0, 1 | finite candidate list |
| 3 | the machine above | 0–2 | Theorem below |

Layer 3 is not a recursive procedure: nested elaboration is a $\mathsf{Goal}$ pushed on $K$. Layers 0–2 never push goals.

### Termination

**Theorem** `[ELAB-TERM-001]`. Assume $T$ is finite, scopes are finite, each call to Layers 0–2 terminates, and the type of every declaration referred to is already available, either from an explicit signature or from earlier elaboration. A dependency cycle through a declaration without a signature is rejected first (`E4001`), so candidate declarations and $\delta$-unfolding never require a new goal. Then from $\langle\mathsf{Goal}(S,\Gamma,E){:}K,V\rangle$ the machine reaches $\langle K,R{:}V\rangle$, with $R$ finite, or stops with a diagnostic, in finitely many steps.

*Proof.* Well-founded induction on $\mu(S)$. By `[ELAB-ALT-001]` there are finitely many alternatives. For one alternative, induct downwards on $n-i$. At position $i$, $\mu(S_i)<\mu(S)$, so by the outer hypothesis $\mathsf{Goal}(S_i,\dots)$ returns a finite $R_i$ in finitely many steps. $\mathsf{Recv}$ then pushes $|R_i|$ frames for position $i+1$, each of which terminates by the inner hypothesis. At $i=n+1$ one call of $\mathsf{build}$ terminates by assumption. Each set therefore stays finite. \qed

The assumption on Layer 0 covers structural comparison only if each recursive comparison either consumes fuel or descends into proper subterms. No complexity bound is claimed: the number of results can grow exponentially with chain length.

(dk-rule-elab-term-002)=
- `[ELAB-TERM-002]` An implementation MAY bound the number of live derivations (default $\ge1024$) and then MUST report `E5009`, never `E5007` or `E5008`.

(dk-rule-elab-conv-001)=
- `[ELAB-CONV-001]` $\mathrm{Conv}$ returns *equal*, *unequal* or *exhausted*. *Exhausted* aborts elaboration of the enclosing declaration with `E4008`. It MUST NOT be treated as *unequal*, and in particular MUST NOT prune an overload or notation candidate.

## Worked Normative Trace: `result : C := A + B * C;
`

Consider an environment with three types `A_T`, `B_T`, `C_T`, values `A : A_T`, `B : B_T`, `C : C_T`, and active notations:
- `mul1`: `*` (`InfixLeft`, `PrecMul`), target `mulBC : (B_T, C_T) -> BC_T`
- `mul2`: `*` (`InfixLeft`, `PrecMul`), target `mulAB : (A_T, B_T) -> AB_T`
- `add1`: `+` (`InfixLeft`, `PrecAdd`), target `addABC : (A_T, BC_T) -> C_T`
- `add2`: `+` (`InfixLeft`, `PrecAdd`), target `addWrong : (A_T, BC_T) -> D_T`
- Precedence order: `PrecAdd` $\prec$ `PrecMul` (`*` binds tighter than `+`).

Tracing `result : C_T := A + B * C;` through Steps 1–5:
- **Pass 1 CST:** Flat `operatorChain`: `[IDENT("A"), SYMBOL("+"), IDENT("B"), SYMBOL("*"), IDENT("C")]`. Expected type from declaration annotation: $E_{\text{opt}} = `C_T`$.
- **Steps 1–2:** No juxtaposition; single-token operators `+` and `*` are both `InfixLeft`.
- **Step 3 (Precedence):** Because `PrecAdd` $\prec$ `PrecMul`, only one structural tree enters $\mathcal{T}$: `Plus(A, Star(B, C))`. (The tree `Star(Plus(A, B), C)` is excluded before typing.)
- **Step 4 (Bottom-Up Type Pruning):**
- Subtree `Star(B, C)`: operands have types $(`B_T`, `C_T`)$. Candidate `mul2` fails (`B_T` $\not\mathrel{<:}$ `A_T`); candidate `mul1` succeeds, producing canonical term \texttt{mulBC\{B, C\} : BC_T}.
- Root \texttt{Plus(A, mulBC\{B, C\})}: operands have types $(`A_T`, `BC_T`)$, checked against $E_{\text{opt}} = `C_T`$. Candidate `add2` yields `D_T` $\not\mathrel{<:}$ `C_T` and is pruned. Candidate `add1` yields `C_T` $\mathrel{<:}$ `C_T` and survives.
- **Step 5 (Gate):** Exactly one valid canonical term remains: \texttt{addABC\{A, mulBC\{B, C\}\}}. Elaboration succeeds deterministically.
