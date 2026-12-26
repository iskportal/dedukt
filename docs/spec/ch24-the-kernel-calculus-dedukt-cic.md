# Chapter 24: The Kernel Calculus DeduKt-CIC

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Logic, Proofs, and Symbolic Computation
```

This chapter is the normative definition of the kernel calculus. Rules are displayed; numbered `[KERN-*]` items are normative side conditions; paragraphs marked *Note* are explanatory. No consistency, subject-reduction or decidability theorem has been proved for these rules (Chapter `§ch:open`).

## Syntax

$$
\begin{aligned}
\ell ::={}& 0 \mid \alpha \mid \ell+1 \mid \max(\ell,\ell) \qquad s ::= \mathsf{Prop}\mid \mathsf{Type}_\ell\\
t,A ::={}& x \mid c_{\bar\ell} \mid s \mid \Pi x{:}A.\,B \mid \lambda x{:}A.\,t \mid t\,u \mid \mathsf{let}\;x{:}A:=t\;\mathsf{in}\;u\\
\mid{}& \Sigma x{:}A.\,B \mid (t,u)_{\Sigma x:A.B} \mid \pi_1 t \mid \pi_2 t \mid \mathbf 1 \mid \star\\
\mid{}& I_{\bar\ell} \mid \mathsf{con}^I_i \mid \mathsf{elim}^{I}_{\ell} \mid \mathsf{Expr}\,A \mid \mathsf{quote}\,q\\
\Gamma ::={}& \cdot \mid \Gamma,x{:}A \mid \Gamma,x{:}A:=t
\end{aligned}
$$

A global environment $\Sigma_g$ holds constants, axioms and inductive blocks. Judgements are $\Phi;\Gamma\vdash\mathsf{ok}$, $\Phi;\Gamma\vdash t:A$ and $\Phi;\Gamma\vdash t\equiv u:A$, where $\Phi$ is a finite set of level constraints.

## Universes and Constraints

(dk-rule-kern-univ-001)=
- `[KERN-UNIV-001]` A constraint is $\ell\le\ell'$; $\ell<\ell'$ abbreviates $\ell+1\le\ell'$. $\Phi$ is admissible iff some assignment of level variables to $\mathbb N$ satisfies it. $\Phi\models\ell\le\ell'$ iff every satisfying assignment makes it true. Every declaration records an admissible $\Phi$.

$$
\frac{}{\Phi;\cdot\vdash\mathsf{ok}}\qquad
\frac{\Phi;\Gamma\vdash A:s\quad x\notin\Gamma}{\Phi;\Gamma,x{:}A\vdash\mathsf{ok}}\qquad
\frac{\Phi;\Gamma\vdash t:A\quad x\notin\Gamma}{\Phi;\Gamma,x{:}A:=t\vdash\mathsf{ok}}
$$

$$
\frac{\Gamma\vdash\mathsf{ok}}{\Gamma\vdash\mathsf{Prop}:\mathsf{Type}_0}\qquad
\frac{\Gamma\vdash\mathsf{ok}}{\Gamma\vdash\mathsf{Type}_\ell:\mathsf{Type}_{\ell+1}}\qquad
\frac{\Gamma\vdash\mathsf{ok}\quad (x{:}A[{:=}t])\in\Gamma}{\Gamma\vdash x:A}
$$

$$
\frac{\Gamma\vdash t:A\quad\Gamma\vdash B:s\quad A\preceq B}{\Gamma\vdash t:B}\;\textsc{(Conv)}
$$

(dk-rule-kern-cum-001)=
- `[KERN-CUM-001]` $\preceq$ is the least preorder containing $\equiv$, with $\mathsf{Type}_\ell\preceq\mathsf{Type}_{\ell'}$ if $\Phi\models\ell\le\ell'$; $\Pi x{:}A.B\preceq\Pi x{:}A'.B'$ if $A\equiv A'$ and $B\preceq B'$; and $\Sigma x{:}A.B\preceq\Sigma x{:}A'.B'$ if $A\preceq A'$ and $B\preceq B'$. $\mathsf{Prop}\not\preceq\mathsf{Type}_\ell$.

## Weakening and Substitution

A substitution $\gamma:\Delta\to\Gamma$ assigns to each variable of $\Gamma$ a term in $\Delta$:

$$
\frac{\Delta\vdash\mathsf{ok}}{\Delta\vdash\cdot:\cdot}\qquad
\frac{\Delta\vdash\gamma:\Gamma\quad\Delta\vdash u:A[\gamma]}{\Delta\vdash(\gamma,u/x):(\Gamma,x{:}A)}\qquad
\frac{\Delta\vdash\gamma:\Gamma\quad\Delta\vdash u\equiv t[\gamma]:A[\gamma]}{\Delta\vdash(\gamma,u/x):(\Gamma,x{:}A:=t)}
$$

(dk-rule-kern-sub-001)=
- `[KERN-SUB-001]` $t[\gamma]$ is capture-avoiding simultaneous substitution, homomorphic on every term former; under a binder $\gamma$ is extended by $x'/x$ with $x'$ fresh. $B[u/x]$ abbreviates the identity substitution updated at $x$.

(dk-rule-kern-sub-002)=
- `[KERN-SUB-002]` *Required metatheorems (unproved):* if $\Gamma\vdash t:A$ and $\Delta\vdash\gamma:\Gamma$ then $\Delta\vdash t[\gamma]:A[\gamma]$; if $\Gamma,\Gamma'\vdash t:A$ and $\Gamma\vdash B:s$ with $x$ fresh then $\Gamma,x{:}B,\Gamma'\vdash t:A$ (weakening). The same hold for $\equiv$.

## Dependent Functions and Local Definitions

Define $\mathsf{pi}(s_1,\mathsf{Prop})=\mathsf{Prop}$, $\mathsf{pi}(\mathsf{Prop},\mathsf{Type}_\ell)=\mathsf{Type}_\ell$, $\mathsf{pi}(\mathsf{Type}_{\ell_1},\mathsf{Type}_{\ell_2})=\mathsf{Type}_{\max(\ell_1,\ell_2)}$.

$$
\frac{\Gamma\vdash A:s_1\quad\Gamma,x{:}A\vdash B:s_2}{\Gamma\vdash\Pi x{:}A.B:\mathsf{pi}(s_1,s_2)}\qquad
\frac{\Gamma,x{:}A\vdash b:B\quad\Gamma\vdash\Pi x{:}A.B:s}{\Gamma\vdash\lambda x{:}A.b:\Pi x{:}A.B}
$$

$$
\frac{\Gamma\vdash f:\Pi x{:}A.B\quad\Gamma\vdash a:A}{\Gamma\vdash f\,a:B[a/x]}\qquad
\frac{\Gamma\vdash t:A\quad\Gamma,x{:}A:=t\vdash u:B}{\Gamma\vdash\mathsf{let}\;x{:}A:=t\;\mathsf{in}\;u:B[t/x]}
$$

$$
(\lambda x{:}A.b)\,a\equiv b[a/x]\;(\beta)\qquad f\equiv\lambda x{:}A.\,f\,x\;(\eta,\ x\notin\mathrm{FV}(f))\qquad \mathsf{let}\;x{:}A:=t\;\mathsf{in}\;u\equiv u[t/x]\;(\zeta)
$$

## Dependent Pairs and Unit

A context type $\{x_1{:}A_1;\dots;x_n{:}A_n\}$ with immutable fields translates to $\Sigma x_1{:}A_1.\dots\Sigma x_n{:}A_n.\mathbf 1$; labels are retained for elaboration only. Define $\mathsf{sig}(\mathsf{Prop},\mathsf{Prop})=\mathsf{Prop}$ and otherwise $\mathsf{sig}(s_1,s_2)=\mathsf{Type}_{\max(|s_1|,|s_2|)}$ with $|\mathsf{Prop}|=0$, $|\mathsf{Type}_\ell|=\ell$.

$$
\frac{\Gamma\vdash A:s_1\quad\Gamma,x{:}A\vdash B:s_2}{\Gamma\vdash\Sigma x{:}A.B:\mathsf{sig}(s_1,s_2)}\qquad
\frac{\Gamma\vdash\Sigma x{:}A.B:s\quad\Gamma\vdash a:A\quad\Gamma\vdash b:B[a/x]}{\Gamma\vdash(a,b):\Sigma x{:}A.B}
$$

$$
\frac{\Gamma\vdash p:\Sigma x{:}A.B}{\Gamma\vdash\pi_1p:A}\qquad
\frac{\Gamma\vdash p:\Sigma x{:}A.B}{\Gamma\vdash\pi_2p:B[\pi_1p/x]}\qquad
\frac{\Gamma\vdash\mathsf{ok}}{\Gamma\vdash\mathbf 1:\mathsf{Type}_0}\qquad\frac{\Gamma\vdash\mathsf{ok}}{\Gamma\vdash\star:\mathbf 1}
$$

$$
\pi_1(a,b)\equiv a\qquad\pi_2(a,b)\equiv b\qquad p\equiv(\pi_1p,\pi_2p)\qquad u\equiv\star\ (u:\mathbf 1)
$$

## Inductive Families

A block has levels, constraints, parameters $\Delta_P$, families $I_j:\Pi\Delta_j.\,s_j$ and constructors

$$
c_i:\Pi\Delta_P.\,\Pi(a_1{:}B_1)\dots(a_m{:}B_m).\;I_{j_i}\,\mathrm{dom}(\Delta_P)\,\bar t_i .
$$

$$
\frac{\forall j.\ \Delta_P\vdash\Pi\Delta_j.s_j:s'_j\qquad\forall i,k.\ \Delta_P,\bar I,a_{<k}\vdash B_k:s_{ik}\qquad\forall i.\ \Delta_P,\bar I,\bar a\vdash \bar t_i:\Delta_{j_i}}{\Sigma_g\vdash\mathsf{ind}(\Delta_P;\bar I;\bar c)\ \mathsf{ok}}
$$

(dk-rule-kern-ind-001)=
- `[KERN-IND-001]` If $s_j=\mathsf{Type}_\ell$ then every $s_{ik}$ of a constructor of $I_j$ satisfies $\Phi\models|s_{ik}|\le\ell$. If $s_j=\mathsf{Prop}$, constructor argument sorts are unrestricted.

(dk-rule-kern-ind-002)=
- `[KERN-IND-002]` All families of a mutual block share $\Delta_P$, and all are in $\mathsf{Prop}$ or all in $\mathsf{Type}$. No family occurs in $\bar t_i$.

(dk-rule-kern-pos-001)=
- `[KERN-POS-001]` Every $B_k$ MUST be strictly positive in $\bar I$, written $\mathsf{SP}(B_k)$:

$$
\frac{\bar I\cap\mathrm{FV}(B)=\emptyset}{\mathsf{SP}(B)}\qquad
\frac{\bar I\cap\mathrm{FV}(\bar p,\bar t)=\emptyset}{\mathsf{SP}(I_j\,\bar p\,\bar t)}\qquad
\frac{\bar I\cap\mathrm{FV}(C)=\emptyset\quad\mathsf{SP}(D)}{\mathsf{SP}(\Pi y{:}C.D)}
$$

$$
\frac{\mathsf{SP}(A)\quad\mathsf{SP}(B)}{\mathsf{SP}(\Sigma x{:}A.B)}\qquad
\frac{G\ \text{inductive}\quad\forall k.\ \bar I\cap\mathrm{FV}(C_k)\ne\emptyset\Rightarrow(\mathrm{PosParams}(G)[k]\wedge\mathsf{SP}(C_k))\quad\bar I\cap\mathrm{FV}(\bar t)=\emptyset}{\mathsf{SP}(G\,\bar C\,\bar t)}
$$

In $\mathsf{SP}(I_j\,\bar p\,\bar t)$ the parameters $\bar p$ are exactly $\mathrm{dom}(\Delta_P)$.

### Family and Constructor Typing

$$
\frac{\mathsf{ind}\in\Sigma_g}{\Gamma\vdash I_j:\Pi\Delta_P.\Pi\Delta_j.\,s_j}\qquad
\frac{\mathsf{ind}\in\Sigma_g}{\Gamma\vdash c_i:\Pi\Delta_P.\Pi\bar a{:}\bar B.\,I_{j_i}\,\mathrm{dom}(\Delta_P)\,\bar t_i}
$$

### Eliminators and Computation

For each family choose a motive $P_j:\Pi\Delta_j.\,\Pi z{:}I_j\,\bar p\,\mathrm{dom}(\Delta_j).\,s_m$. For a recursive argument $a_k:\Pi\bar y{:}\bar Y.\,I_r\,\bar p\,\bar u$ the induction hypothesis is $h_k:\Pi\bar y{:}\bar Y.\,P_r\,\bar u\,(a_k\,\bar y)$. The method for $c_i$ has type

$$
M_i=\Pi\bar a{:}\bar B.\,\Pi\bar h.\;P_{j_i}\,\bar t_i\,(c_i\,\bar p\,\bar a)
$$

$$
\frac{\Gamma\vdash\bar p:\Delta_P\quad\Gamma\vdash P_r\ \text{(all $r$)}\quad\Gamma\vdash m_i:M_i\quad\Gamma\vdash\bar u:\Delta_j\quad\Gamma\vdash z:I_j\,\bar p\,\bar u}{\Gamma\vdash\mathsf{elim}_j\,\bar p\,\bar P\,\bar m\,\bar u\,z:P_j\,\bar u\,z}
$$

$$
\mathsf{elim}_{j_i}\,\bar p\,\bar P\,\bar m\,\bar t_i\,(c_i\,\bar p\,\bar a)\equiv m_i\,\bar a\,\overline{(\lambda\bar y.\,\mathsf{elim}_r\,\bar p\,\bar P\,\bar m\,\bar u\,(a_k\,\bar y))}\quad(\iota)
$$

(dk-rule-kern-elim-001)=
- `[KERN-ELIM-001]` If $s_j=\mathsf{Type}_\ell$, or $I_j$ is a subsingleton, $s_m$ is any sort; otherwise $s_m=\mathsf{Prop}$.

(dk-rule-kern-elim-002)=
- `[KERN-ELIM-002]` A $\mathsf{Prop}$ family is a *subsingleton* iff its block is not mutual and either it has no constructor, or it has exactly one constructor each of whose non-parameter arguments is a proof or occurs as one of the result indices $\bar t_i$.

(dk-rule-kern-ind-003)=
- `[KERN-IND-003]` Direct and mutual recursion use the rules above; nested occurrences use `[KERN-NEST-001]`–`[KERN-NEST-005]`.

### Nested Occurrences

(dk-rule-kern-nest-001)=
- `[KERN-NEST-001]` **Nested closure.** For a block $\bar I$, $N(\bar I)$ is the least set of type instances containing the families $I_j$, and containing $G\,\bar C$ whenever $\bar I\cap\mathrm{FV}(\bar C)\ne\emptyset$ and $G\,\bar C\,\bar t$ occurs, possibly under $\Pi$, as a constructor argument of a member. The constructors of a member $G\,\bar C$ are those of $G$ with its parameters replaced by $\bar C$. Each $G\,\bar C$ MUST satisfy the last $\mathsf{SP}$ rule and re-satisfy the universe admissibility check `[KERN-IND-001]` after substituting $\bar C$ for $G$'s parameters (or instantiate a universe-polymorphic $G$), and $N(\bar I)$ MUST be finite; otherwise `E6005`.

(dk-rule-kern-nest-002)=
- `[KERN-NEST-002]` **Generalized eliminator.** There is one motive $P_J:\Pi\Delta_J.\,J\,\bar u\to s_m$ for every $J\in N(\bar I)$, one method for every constructor of every member, and one eliminator $\mathsf{elim}_J$ per member, all sharing motives and methods. Values of $G\,\bar C$ remain values of $G$; no copy of $G$ is introduced. If any member $J\in N(\bar I)$ resides in $\mathsf{Prop}$, the shared motive sort $s_m$ MUST be $\mathsf{Prop}$ (unless $J$ is a subsingleton inductive per `[TYPE-ELIM-002]`).

(dk-rule-kern-nest-003)=
- `[KERN-NEST-003]` **Hypotheses.** A constructor argument $a_k:\Pi\bar y{:}\bar Y.\,J\,\bar u$ with $J\in N(\bar I)$ receives $h_k:\Pi\bar y{:}\bar Y.\,P_J\,\bar u\,(a_k\,\bar y)$. Thus hypotheses propagate through the enclosing constructors.

(dk-rule-kern-nest-004)=
- `[KERN-NEST-004]` **Computation.** For each constructor $c$ of each member $J$:

$$
\mathsf{elim}_J\,\bar P\,\bar m\,(c\,\bar a)\equiv m_c\,\bar a\,\overline{(\lambda\bar y.\,\mathsf{elim}_{J_k}\,\bar P\,\bar m\,(a_k\,\bar y))}\quad(\iota_{\mathrm{nest}})
$$

These equations are part of $\equiv$.

(dk-rule-kern-nest-005)=
- `[KERN-NEST-005]` A block with nested members counts as mutual for `[KERN-ELIM-002]`.

For `Rose := node : Nat -> List<Rose> -> Rose`, $N=\{`Rose`,`List<Rose>`\}$, with motives $P$, $Q$ and methods for `node` (hypothesis $Q\,ks$), `nil` and `cons` (hypotheses $P\,k$, $Q\,ks$). Obligations `O-ELIM-NESTED` (subject reduction and consistency of $\iota_{\mathrm{nest}}$).

### Standard Connectives

These are instances of the schema, with levels implicit:

$$
\begin{aligned}
\mathsf{True}&:\mathsf{Prop}::=\mathsf{trivial} &
\mathsf{False}&:\mathsf{Prop}::=\\
\mathsf{And}\,P\,Q&:\mathsf{Prop}::=\mathsf{intro}:P\to Q\to\mathsf{And}\,P\,Q &
\mathsf{Or}\,P\,Q&:\mathsf{Prop}::=\mathsf{inl}:P\to\dots\mid\mathsf{inr}:Q\to\dots\\
\mathsf{Exists}\,A\,P&:\mathsf{Prop}::=\mathsf{ex}:\Pi x{:}A.\,P\,x\to\mathsf{Exists}\,A\,P &
\mathsf{Eq}\,A\,a&:A\to\mathsf{Prop}::=\mathsf{refl}:\mathsf{Eq}\,A\,a\,a
\end{aligned}
$$

$\mathtt{forall}$ is $\Pi$ into $\mathsf{Prop}$; $\mathtt{Not}\,P$ is $P\to\mathsf{False}$; `Decidable<P>` is the two-constructor family in $\mathsf{Type}_0$ with arguments $P$ and $P\to\mathsf{False}$. `subst`, `cong`, `sym`, `trans` and `absurd` are definitions by $\mathsf{elim}$. A `sealed` or `enum` type translates to a block with one constructor per variant, whose arguments are the variant's immutable fields.

## Proof Irrelevance and Definitional Equality

$$
\frac{\Gamma\vdash P:\mathsf{Prop}\quad\Gamma\vdash p:P\quad\Gamma\vdash q:P}{\Gamma\vdash p\equiv q:P}\qquad
\frac{(c:A:=t)\in\Sigma_g\quad c\ \text{is \texttt{@pure @total}}}{\Gamma\vdash c\equiv t:A}\;(\delta)
$$

(dk-rule-kern-eq-001)=
- `[KERN-EQ-001]` $\equiv$ is the least equivalence relation that is a congruence for every term former (for $\mathsf{quote}$ only in its splice arguments), and is closed under $\beta$, $\delta$, $\iota$, $\zeta$, the projection equations, $\eta$ for $\Pi$, $\Sigma$ and $\mathbf 1$, and proof irrelevance. A local definition $x{:}A:=t\in\Gamma$ gives $x\equiv t$. Definitional equality relates only well-typed terms under a well-formed context ($\Gamma\vdash\mathsf{ok}$, matching `WfCtx` in `Kernel.lean`); in particular, congruence rules carry the typing premises required to preserve typing (e.g.\ `congLam` requires $\Gamma\vdash A:s$ and `congPair` requires $\Gamma,x{:}A\vdash B:s$).

## Quotation

$\mathsf{Expr}\,A$ is an opaque type former. $q$ is a term with holes $\mathsf{splice}\,m$.

$$
\frac{\Gamma\vdash A:\mathsf{Type}_\ell}{\Gamma\vdash\mathsf{Expr}\,A:\mathsf{Type}_\ell}\qquad
\frac{\overline{\Gamma\vdash m_i:\mathsf{Expr}\,A_i}\quad\Gamma,\overline{h_i{:}A_i}\vdash q[h_i/\mathsf{splice}\,m_i]:A}{\Gamma\vdash\mathsf{quote}\,q:\mathsf{Expr}\,A}
$$

$$
\mathsf{quote}\,q[\mathsf{splice}(\mathsf{quote}\,r)]\equiv\mathsf{quote}\,q[r]
$$

(dk-rule-kern-quote-002)=
- `[KERN-QUOTE-002]` In a kernel term, the body of a quotation MAY refer to global constants. A variable of the enclosing local context MAY be captured only through `splice`; a direct reference is rejected (`E6003`). Otherwise substitution and $\beta$ would rewrite quoted syntax and identify quotations with different bodies. `Core` quotations are unaffected. The spliced term MUST have type $\mathsf{Expr}\,A$ (`[SYM-SPLICE-001]`): there is no implicit lifting of a value into its syntax; values of `Liftable` types use the explicit library helper `lift(x)` (resolving O3).

(dk-rule-kern-quote-001)=
- `[KERN-QUOTE-001]` There is no eliminator. Apart from the equation above and congruence in the splice arguments $m_i$, two quotations are equal only if their bodies are $\alpha$-equal; reduction does not enter a quotation.

```dedukt
// accepted: the local is already syntax and is spliced
wrap : (x : Expr<Nat>) -> Expr<Nat> := { quote { Succ{ splice { x } } }; };
// rejected with E6003 in a proof: direct capture of a local
bad : (x : Nat) -> Expr<Nat> := { quote { Succ{x} }; };
```

## What the Kernel Excludes

(dk-rule-kern-excl-001)=
- `[KERN-EXCL-001]` Mutation, loops, exceptions, `lazy`, FFI, `Any`, structural width subtyping and notations are not kernel constructs. The elaborator MUST remove notations and make any use of context subtyping explicit by rebuilding the target context from projections.

(dk-rule-kern-excl-002)=
- `[KERN-EXCL-002]` Every `when` and every recursive definition reaching the kernel MUST be eliminator applications produced by Section `§sec:k-translate`. The kernel has no pattern matching and no recursion primitive.

## Translation of `when
 and Recursion`

The elaborator builds a kernel term; the kernel checks it like any other term. Neither exhaustiveness nor termination is accepted on the elaborator's word.

(dk-rule-tran-when-001)=
- `[TRAN-WHEN-001]` Every `when` in a `Proof` term is compiled to a case tree and then to nested $\mathsf{elim}$ applications, one per split. The motive abstracts the scrutinee, its indices and every hypothesis whose type depends on them. A guard or `Bool`-valued pattern becomes $\mathsf{elim}_{\mathtt{Bool}}$ with the remaining branches as the `false` case. A non-exhaustive match is `E4020`.

(dk-rule-tran-when-002)=
- `[TRAN-WHEN-002]` **Dependent matching.** For each constructor, its indices are unified with those of the scrutinee by the steps deletion, solution, injectivity, conflict and cycle; each step is a term over `Eq` and $\mathsf{elim}$. A conflict or cycle makes the case impossible and it is closed by $\mathsf{elim}_{\mathtt{False}}$. A problem none of the steps solves is `E6006`.

(dk-rule-tran-rec-001)=
- `[TRAN-REC-001]` **Structural recursion** becomes an eliminator application; calls on immediate subterms use the induction hypotheses, and calls on deeper subterms use a hypothesis that tabulates all smaller results (course of values) built by the same eliminator.

(dk-rule-tran-rec-002)=
- `[TRAN-REC-002]` **Mutual and nested recursion** use one motive per function or nested member in the shared eliminator of `[KERN-NEST-002]`. Functions that do not follow one block are combined into one function over a sum and translated by `[TRAN-REC-003]`.

(dk-rule-tran-rec-003)=
- `[TRAN-REC-003]` **Well-founded recursion** is accessibility induction. $\mathsf{Acc}\,R\,x:\mathsf{Prop}$ has the single constructor $\mathsf{intro}:(\forall y,\,R\,y\,x\to\mathsf{Acc}\,R\,y)\to\mathsf{Acc}\,R\,x$, an ordinary inductive family and a subsingleton. For body $b$,

$$
f\;:=\;\lambda x.\;\mathsf{elim}_{\mathsf{Acc}}\;(\lambda x\,\_.\,B\,x)\;(\lambda x\,\_\,\mathit{ih}.\;b[\,f\,y\mapsto \mathit{ih}\,y\,p_y\,])\;x\;(\mathsf{wf}\,x)
$$

where each $p_y:R\,y\,x$ is the decreasing proof of that call. A measure $m$ uses $R\,y\,x := m\,y < m\,x$; lexicographic measures use the lexicographic order.

(dk-rule-tran-rec-004)=
- `[TRAN-REC-004]` The termination checker MUST construct $\mathsf{wf}$ and every $p_y$; failure is `E6002`. If the kernel rejects a generated term the declaration is rejected.

Obligation `O-TRAN`: the generated term is well typed and satisfies the source equations up to $\equiv$ or, for well-founded recursion, propositionally.
