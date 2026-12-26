# 50. Mathematical Notation Theory

```{dk-status} normative
:profile: Notation
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS Elaborator & Notation Pool)
:spec: Chapters 20–21
```

## 50.1 Two-Pass Parsing and the Surface-Interface Theorem

Allowing arbitrary user-defined operators during Pass-1 lexing/parsing makes grammars context-sensitive and breaks incremental IDE tooling. DeduKt separates parsing into two formal stages:

1. **Pass 1 (Context-Free Surface Tree $S$):** Parses source text using fixed ANTLR4 grammars (`DeduKtLexer.g4`, `DeduKtParser.g4`) into an unresolved surface tree preserving operator chains, juxtaposition chains, circumfix delimiters, and braced scripts.
2. **Pass 2 (Type-Directed Elaboration):** Resolves $S$ in typing environment $\Gamma$ with expected type $E$ into a canonical core AST term $e$:

$$\Gamma \vdash S \leadsto e : T$$

**Meaning-Preservation Principle:** Notation never introduces new runtime semantics. Every elaborated term $e$ is a standard `Core`/`Proof` canonical AST node whose dynamic behavior is determined solely by Chapter 49.

## 50.2 Partial-Order Precedence Graphs

Rather than a total order on integers, DeduKt models operator precedence as a **strict partial order** $(P, \prec)$ represented as a DAG:
- $p_1 \prec p_2$ means $p_2$ binds tighter than $p_1$.
- **Acyclicity invariant:** Adding an edge that creates a cycle in $(P, \prec)$ is rejected ({dk-diag}`E5001`).
- **Incomparability rejection:** If two adjacent infix operators $o_1, o_2$ have incomparable precedences ($p(o_1) \not\prec p(o_2)$, $p(o_2) \not\prec p(o_1)$, and $p(o_1) \neq p(o_2)$), Pass 2 rejects the unparenthesized chain with {dk-diag}`E5002`.
- **Same-precedence associativity:** Equal-precedence operators must agree on associativity (`InfixLeft` or `InfixRight`); mixing associativities or chaining `InfixNonAssoc` emits {dk-diag}`E5002` or {dk-diag}`E5006`.

## 50.3 Pattern-Based Notation and Linearity

A pattern notation binds a surface pattern $P(\vec{m})$ over typed metavariables $m_i \in \{\mathsf{Term}, \mathsf{Index}, \mathsf{Name}, \mathsf{Literal}\}$ to a canonical target expression. Patterns must be **linear** (each metavariable occurs at most once in the pattern); non-linear patterns are rejected with {dk-diag}`E5010` because structural equality during Pass-2 parsing would conflate parsing with semantic equality.

## 50.4 The Elaboration Machine and Termination

Type-directed elaboration searches candidate readings of operator chains, juxtaposition, and overloaded notations (Specification Chapter 21). To guarantee **decidability and termination**:

1. **Well-founded measure $\mu(S, \Gamma, E)$:** Every transition strictly reduces the structural size of the surface tree $S$ or moves to a strictly lower elaboration layer (Layer 0: backtick desugaring → Layer 1: operator segmentation & precedence trees → Layer 2: juxtaposition & circumfix → Layer 3: bidirectional type-checking & witness resolution).
2. **Memoization:** Elaboration sub-goals are memoized on the key $(S, \Gamma, E)$ (`[ELAB-ALT-001]`), preventing exponential blowup on ambiguous chains.
3. **Uniqueness gate:** After filtering candidates by typing and witness resolution:
   - $0$ valid readings $\implies$ {dk-diag}`E5007` (no typed reading),
   - $1$ valid reading $\implies$ deterministic canonical AST $e$,
   - $\ge 2$ valid readings $\implies$ {dk-diag}`E5008` (ambiguous elaboration).
4. **Budget bound:** An explicit exploration budget prevents pathological inputs from hanging the compiler ({dk-diag}`E5009`).

The abstract termination and uniqueness gate property is formally proved in `lean/DeduKt/Elaboration.lean` (`Elaboration.run`, `Elaboration.gate_ok`).
