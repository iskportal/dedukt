# Chapter 29: Formal Operational Semantics

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Operational Semantics, Runtime, and Numerics
```

This chapter gives an abstract machine for erased canonical programs. It replaces informal environment and frame conventions with one continuation stack. Determinism and type safety are obligations, not results.

## Configurations and Values

A task state is $\langle c\mid\rho\mid K\rangle$ with shared store $\sigma$. The control $c$ is a canonical expression or statement, or a *completion* $\kappa::=\mathsf{val}(v)\mid\mathsf{raise}(v)\mid\mathsf{ret}(v)\mid\mathsf{brk}(L)\mid\mathsf{cont}(L)$. $\rho$ maps binders to values or locations. $K$ is a stack of frames.

$$
\begin{aligned}
v::={}&\mathsf{Task}(t)\mid\mathsf{Scope}(n)\\
\mid{}&\mathsf{Lit}(c)\mid\mathsf{Exact}(q)\mid\mathsf{Real}(o)\mid\mathsf{Float}(f)\mid()\mid\mathsf{Erased}\mid\mathsf{Clos}(\bar x,e,\rho)\mid\mathsf{Ctx}(C,\overline{f\mapsto w})\\
\mid{}&\mathsf{List}(\bar v)\mid\mathsf{Tensor}(l,\mathit{shape})\mid\mathsf{Code}(e)\\
w::={}&v\mid\mathsf{ref}(l)\mid\mathsf{lazyref}(l)\\
\mathit{cell}::={}&\mathsf{Mut}(v)\mid\mathsf{Uninit}(e,\rho,m)\mid\mathsf{Evaluating}(t,e,\rho,m)\mid\mathsf{Value}(v)
\end{aligned}
$$

with $m\in\{\mathsf{Synchronized},\mathsf{Publication},\mathsf{Unsynchronized}\}$. The annotation values `SYNCHRONIZED`, `PUBLICATION` and `NONE` denote these three modes in that order.

A variant of a `sealed` type is a template: its values are $\mathsf{Ctx}(C,\dots)$ and the tag $C$ is what `DestructPat` and `TypeTestExpr` inspect. A whole configuration is a finite map from task identifiers to task states over one store; any runnable task may take the next step (Chapter `§ch:concurrency`).

## Evaluation Order and Propagation

(dk-rule-opsem-seq-001)=
- `[OPSEM-SEQ-001]` For a node with operands $e_1\dots e_n$ the machine evaluates $e_1,\dots,e_n$ left to right, pushing one frame per pending operand, then applies the node's rule to the values.

(dk-rule-opsem-abr-001)=
- `[OPSEM-ABR-001]` A completion other than $\mathsf{val}$ discards frames until one that handles it: a function frame (for $\mathsf{ret}$), a loop frame with matching label or, if unlabelled, the nearest loop frame (for $\mathsf{brk}$, $\mathsf{cont}$), or a $\mathsf{Try}$, $\mathsf{Fin}$ or $\mathsf{Lazy}$ frame. Unhandled $\mathsf{raise}$ ends the task.

## Expression Rules

Each row is the transition once operands are values. "ev $e$; then" pushes a frame and evaluates $e$.

\small

| Node | Transition |
| --- | --- |
| `VarExpr` | value: yield $\rho(x)$; $\mathsf{ref}(l)$: yield $\sigma(l)$; $\mathsf{lazyref}(l)$: *force* $l$ |
| `LitExpr` | yield the literal value |
| `CallExpr` | ev callee, witness arguments, arguments. For $\mathsf{Clos}(\bar x,b,\rho_c)$: push $\mathsf{Fn}(\rho)$, continue with $b$ in $\rho_c[\bar x\mapsto\bar v]$. A primitive applies its $\delta$-table and yields a value or $\mathsf{raise}$ |
| function return | on $\mathsf{val}(v)$ or $\mathsf{ret}(v)$ at $\mathsf{Fn}(\rho)$: restore $\rho$, yield $v$ |
| `LambdaExpr` | yield $\mathsf{Clos}(\bar x,b,\rho\|_{\mathrm{FV}(b)\setminus\bar x})$; immutable entries copy values, `mut` and `lazy` entries copy locations |
| `CtxLiteral` | initialize the members in order in a child scope, then yield $\mathsf{Ctx}$ of those not marked `local` |
| `CtxConstruct` | ev supplied arguments in source order; then initialize the remaining members in `InitPlan` order: immutable to a value, `mut` to a fresh $\mathsf{Mut}$ cell, `lazy` to a fresh $\mathsf{Uninit}$ cell without evaluation. A $\mathsf{raise}$ abandons construction; no instance is observable, other effects remain |
| `InstantiateExpr` | type arguments are erased; yield the value of the callee |
| `ProjectExpr` | from $\mathsf{Ctx}(C,\dots,f\mapsto w,\dots)$ read $w$ as for `VarExpr` |
| `ListExpr` | yield $\mathsf{List}(v_1,\dots,v_n)$ |
| `InjectExpr` | ev operand; yield it unchanged (`[IND-VAR-006]`) |
| `ProdProjExpr` | ev operand; yield its component $i$ |
| `TypeTestExpr` | yield whether the dynamic constructor or type of $v$ is a subtype of the target |
| `BlockExpr` | push $\mathsf{Scope}(\rho)$; execute statements, then the result; restore $\rho$ on every completion |
| `IfExpr` | ev condition; continue with the chosen branch |
| `WhenExpr` | ev scrutinee once; test branches in order. In a branch test patterns left to right; on the first match bind, then ev the guard; `true` selects the body, `false` moves to the next branch. No match raises `MatchError` (unreachable for checked exhaustive matches) |
| `LoopExpr` | push $\mathsf{Loop}(L,c,b,\rho)$ and ev $c$; on `true` ev $b$; after $\mathsf{val}$ or $\mathsf{cont}$ restore $\rho$ and ev $c$; on `false` or $\mathsf{brk}$ pop and yield $()$ |
| `TryExpr` | push $\mathsf{Try}(\mathit{catches},f,\rho)$, ev body. On $\mathsf{raise}(x)$ take the first matching catch and run it under $\mathsf{Fin}(f,\rho)$; any other completion, or an unmatched raise, goes to $\mathsf{Fin}(f,\rho)$ |
| finally | at $\mathsf{Fin}(f,\rho)$ with $\kappa$: ev $f$ under $\mathsf{Then}(\kappa)$; if $f$ yields $\mathsf{val}$, resume $\kappa$; otherwise $f$'s completion replaces $\kappa$ |
| `MutAssignExpr` | ev receiver and indices, then the value; update the `Mut` cell or call `set`; yield $()$ |
| `LazyInitExpr` | allocate $\mathsf{Uninit}(e,\rho,m)$; yield $\mathsf{lazyref}(l)$ without forcing |
| `QuoteExpr` | ev each `SpliceExpr` operand left to right, substitute the resulting code capture-avoidingly, yield $\mathsf{Code}$. Nothing else inside is evaluated |
| `SpliceExpr` | compile-time only as a node: it has no transition outside `QuoteExpr` |
| `ExternCall` | ev arguments; an external oracle yields a completion $\mathsf{val}$ or $\mathsf{raise}$ and a new store; outside the safe subset |

## Statements and Declarations

\small

| Node | Transition |
| --- | --- |
| `BindStmt` | ev initializer; extend $\rho$ |
| `MultiBindStmt` | ev initializer once; bind the components in order (`[DECL-MULTI-002]`) |
| `MutBindStmt` | ev initializer; fresh $\mathsf{Mut}(v)$ cell; bind $\mathsf{ref}(l)$ |
| `LazyBindStmt` | fresh $\mathsf{Uninit}(e,\rho,m)$; bind $\mathsf{lazyref}(l)$ |
| `MutAssignStmt` | as `MutAssignExpr` |
| `ReturnStmt` | ev operand or $()$; completion $\mathsf{ret}(v)$ |
| `BreakStmt`, `ContinueStmt` | completion $\mathsf{brk}(L)$, $\mathsf{cont}(L)$ |
| `ThrowStmt` | ev operand; completion $\mathsf{raise}(v)$ |
| `ExprStmt` | ev expression; discard the value |
| `DeclStmt` | as the declaration row below, in the local scope |
| `ValDecl`, `MutDecl` | global cell, initialized on first use as a $\mathsf{Synchronized}$ lazy cell, or when the file's script reaches the declaration; `MutDecl` then behaves as a `Mut` cell |
| `LazyDecl` | global cell $\mathsf{Uninit}$ with its declared mode |
| `TemplateDecl`, `TypeDecl`, `SealedDecl`, `EnumDecl`, `AxiomDecl`, `UsingDecl` | compile-time only |
| `CoreModule.script` | statements executed in order when the file is run (`[EXEC-RUN-001]`) |

## Forcing Lazy Cells

Forcing $l$ in task $t$ with cell state and mode $m$; $H_t$ is the set of cells $t$ is currently computing.

\small

| State | Mode | Transition |
| --- | --- | --- |
| $\mathsf{Value}(v)$ | any | yield $v$; with an acquire edge for \textsf{Synchronized}, \textsf{Publication} |
| any non-\textsf{Value}, $l\in H_t$ | any | $\mathsf{raise}(`LazyCycleError`)$ |
| $\mathsf{Uninit}$ | \textsf{Synchronized} | atomically to $\mathsf{Evaluating}(t,\dots)$; add $l$ to $H_t$; ev thunk under $\mathsf{Lazy}(l,\rho)$ |
| $\mathsf{Evaluating}(t')$, $t'\ne t$ | \textsf{Synchronized} | block |
| $\mathsf{Uninit}$ | \textsf{Publication} | add $l$ to $H_t$; ev thunk under $\mathsf{Lazy}(l,\rho)$; the cell stays $\mathsf{Uninit}$ |
| $\mathsf{Uninit}$ | \textsf{Unsynchronized} | to $\mathsf{Evaluating}(t,\dots)$; add $l$ to $H_t$; ev thunk |
| $\mathsf{Evaluating}(t')$, $t'\ne t$ | \textsf{Unsynchronized} | data race: which value each task observes and how often the thunk runs are unspecified; no memory corruption |

At $\mathsf{Lazy}(l,\rho)$, always restore $\rho$ and remove $l$ from $H_t$. On $\mathsf{val}(v)$: \textsf{Synchronized} stores $\mathsf{Value}(v)$ with a release edge and wakes waiters; \textsf{Publication} atomically stores $\mathsf{Value}(v)$ if none is stored and yields the stored value; \textsf{Unsynchronized} stores and yields $v$. On $\mathsf{raise}(x)$: the cell returns to $\mathsf{Uninit}$ if it is not already $\mathsf{Value}$, waiters wake, and the raise propagates. The thunk is a function body boundary: it cannot contain `return`, `break` or `continue` targeting an enclosing frame (`E3010`).

## Safety Obligation

(dk-rule-opsem-sound-001)=
- `[OPSEM-SOUND-001]` *Unproved obligation* (`O-CORE-SAFE`): a well-typed configuration without `ExternCall` is final, can step, or is deadlocked on tasks, locks or channels; every step preserves typing of configuration and store.
