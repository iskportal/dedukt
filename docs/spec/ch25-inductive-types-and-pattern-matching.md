# Chapter 25: Inductive Types and Pattern Matching

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Logic, Proofs, and Symbolic Computation
```

## `sealed
, `enum`, and Recursive Data Types`

Algebraic data types are formed as `sealed` sums of variant contexts (or `enum` for nullary unit variants):

```dedukt
Zero := {};
Succ := { pred : Nat; };
sealed Nat := Zero + Succ;
```

## Variants as Types and Constructors

For `sealed S := V1 + ... + Vn`:

(dk-rule-ind-var-000)=
- `[IND-VAR-000]` A single payload type `Vi` MAY belong to multiple `sealed` types, with a distinct canonical injection per `(Vi, S)` pair (resolving O9).

(dk-rule-ind-var-001)=
- `[IND-VAR-001]` Each `Vi` is a type, the *payload type*; its values are those built with its constructor.

(dk-rule-ind-var-002)=
- `[IND-VAR-002]` \texttt{Vi\{\dots\}} is the constructor of `Vi` and has type `Vi` (`[CTX-INST-004]`).

(dk-rule-ind-var-003)=
- `[IND-VAR-003]` There is a canonical injection $\mathsf{inj}_{S,i}:V_i\to S$. $V_i<:S$ holds, and the elaborator MUST materialize every use as `InjectExpr`. Injections are the only route from a variant to its parent.

$$
\frac{\Gamma\vdash e\Rightarrow V_i\qquad V_i\ \text{is a variant of}\ S}{\Gamma\vdash e\Leftarrow S\;\leadsto\;\mathsf{inj}_{S,i}\,e}
$$

(dk-rule-ind-var-004)=
- `[IND-VAR-004]` In the kernel, `Vi` is a single-constructor inductive type and $S$ the inductive family with constructors $\mathsf{inj}_{S,i}$. Variants that mention $S$ recursively are declared with $S$ in one block (nested or mutual as required).

(dk-rule-ind-var-005)=
- `[IND-VAR-005]` Matching a value of type $S$ with the pattern \texttt{Vi\{x\}} eliminates $S$ and then the payload; a scrutinee of type `Vi` eliminates the payload only. $\iota$ applies to $\mathsf{inj}_{S,i}\,v$; injections are injective and have disjoint images.

(dk-rule-ind-var-006)=
- `[IND-VAR-006]` At run time injection is the identity on the tagged value.

(dk-rule-ind-var-007)=
- `[IND-VAR-007]` Variance-lifted coercion from a variant type to its parent (e.g.\ `List<Circle>` to `List<Shape>`) is forbidden in v1.0; use explicit mapping (e.g.\ `xs.map(...)`) instead. Variant subtyping applies at top level via `InjectExpr` only (resolving O15).

```dedukt
Circle := { radius : Real; };
Rectangle := { width : Real; height : Real; };
sealed Shape := Circle + Rectangle;
{
    c : Circle := Circle{radius := 2.0};
    s : Shape := c;                        // InjectExpr
}
```

Obligation `O-VARIANT`: the translation preserves typing and equality.

## Strict Positivity Condition

To preserve logical consistency under the `Proof` profile, every recursive `sealed` type $I$ MUST satisfy **strict positivity**:

(dk-rule-proof-pos-001)=
- `[PROOF-POS-001]` In every constructor field type $F$ of an inductive type $I$, $I$ MUST NOT occur to the left of any function arrow `->` inside $F$ (e.g., \texttt{Bad := \{ f : Bad -> False; \};} is rejected with `E6001`).

(dk-rule-proof-pos-002)=
- `[PROOF-POS-002]` **Strict positivity judgement:** Define mutually the judgments "$I$ occurs strictly positively in $T$" ($\mathrm{SPos}(I, T)$) and "$I$ does not occur in $T$" ($I \notin \mathrm{FV}(T)$):
- If $I \notin \mathrm{FV}(T)$, then $\mathrm{SPos}(I, T)$ holds.
- $\mathrm{SPos}(I, I\langle\bar{a}\rangle)$ holds if $I \notin \mathrm{FV}(\bar{a})$.
- $\mathrm{SPos}(I, (x : A) \to B)$ holds iff $I \notin \mathrm{FV}(A)$ and $\mathrm{SPos}(I, B)$.
- For a previously declared inductive type $G\langle\bar{p}\rangle$, $\mathrm{SPos}(I, G\langle\bar{A}\rangle)$ holds iff every parameter $p_k$ where $I \in \mathrm{FV}(A_k)$ is strictly positive in all constructors of $G$ and $\mathrm{SPos}(I, A_k)$ holds (nested inductive condition).
  

  Every constructor field type $F$ of $I$ MUST satisfy $\mathrm{SPos}(I, F)$; otherwise the kernel rejects $I$ with `E6001`.

(dk-rule-proof-pos-003)=
- `[PROOF-POS-003]` **Mechanically checkable positivity parameter table:** When an inductive (or mutual inductive) declaration $G\langle p_1, \dots, p_r \rangle$ is accepted by the kernel, the kernel computes and records a boolean vector $\mathrm{PosParams}(G) \in \{`true`, `false`\}^r$ where $\mathrm{PosParams}(G)[k] = `true`$ iff $p_k$ occurs strictly positively in every constructor field of $G$ (and never in an index or left of an arrow). Checking condition (4) of `[PROOF-POS-002]` for any later nested inductive $I$ is then a purely mechanical lookup of $\mathrm{PosParams}(G)[k]$.

## Exhaustive Matching vs.\ Structural Induction

Matching on an inductive value in a `when` expression checks exhaustiveness against all constructors of the `sealed` type. When the result type depends on the scrutinee (dependent elimination), each branch refines the expected type by substituting the matched constructor pattern for the scrutinee.
