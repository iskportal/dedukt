# Chapter 34: Compiler, Runtime, and FFI Interface Contracts

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Interfaces, Diagnostics, and Conformance
```

This chapter defines the abstract interfaces that any conforming DeduKt compiler and runtime MUST uphold without prescribing internal implementation choices.

## Normative Compilation Pipeline

Every conforming implementation MUST logically preserve the observable staging of the following five phases:
- **Lexing & Pass-1 Parsing:** Applies `[SRC-REG-*]` to the whole file and produces the context-free CST conforming to `DeduKtLexer.g4` and `DeduKtParser.g4` (Chapters `§ch:lexical` and `§ch:grammar`).
- **Name Resolution & Scope Checking:** Resolves packages, `using` imports, `local` visibility, and forward references (Chapters `§ch:declarations`–`§ch:modules`).
- **Pass-2 Type-Directed Elaboration:** Resolves notations, overloads, witnesses, bidirectional types, and definitional conversion into the **Canonical AST** (Chapters `§ch:type-system`–`§ch:elaboration`).
- **Verification (`Proof` profile):** Independently runs the trusted proof kernel, strict positivity check, and `@total` termination check on the Canonical AST (Chapters `§ch:propositions`–`§ch:termination`).
- **Erasure & Execution/Codegen:** Erases `Prop` terms and emits target code or interprets canonical terms according to Chapter `§ch:opsem`.

## Canonical AST Contract

The Canonical AST handed from Phase 3 to Phases 4 and 5 MUST satisfy:

(dk-rule-intf-ast-001)=
- `[INTF-AST-001]` Every identifier is resolved to a globally unique symbol ID; no unqualified ambiguous names remain.

(dk-rule-intf-ast-002)=
- `[INTF-AST-002]` Every expression node carries its fully elaborated static type; all implicit type arguments, property witnesses, and curried auto-peelings are materialized explicitly.

(dk-rule-intf-ast-003)=
- `[INTF-AST-003]` Every surface operator, juxtaposition, script, circumfix and notation form is replaced by explicit canonical calls or constructions; backtick boundaries and wildcards in expressions do not exist.

(dk-rule-intf-ast-005)=
- `[INTF-AST-005]` The canonical AST is the normative contract of the compiler: every node has the static rule, runtime behaviour, profile, kernel eligibility, restrictions and obligations of Section `§sec:ast-static`. An implementation MUST NOT emit a node outside this schema.

(dk-rule-intf-ast-004)=
- `[INTF-AST-004]` **Bijection with `Expr<T>`:** The built-in symbolic type `Expr<T>` (Chapter `§ch:symbolic`) is a typed, read-only view of the canonical expression node `CoreExpr` whose static `ty` field equals `T`. Quotations \texttt{quote \{ e \}} materialize the exact elaborated `CoreExpr` node; splicing unquotes a `CoreExpr` inside a quotation with full binder hygiene.

### Canonical AST Schema

Every conforming elaborator MUST produce canonical AST nodes structurally isomorphic to the following schema. Every `CoreExpr` additionally carries `prov : SourceProvenance`, `ty : CoreType` and `eff : EffectSet`.

```dedukt
SymbolId         := { module : String; id : UInt64; };
BinderId         := { name : String; unique : UInt64; };
SourceSpan       := { file : String; line : UInt32; col : UInt32; len : UInt32; };
SourceProvenance := Direct { span : SourceSpan; }
                  + Expanded { origin : SourceSpan; site : SourceSpan; };
UniverseLevel    := LZero {} + LVar { name : String; } + LSucc { of : UniverseLevel; }
                  + LMax { left : UniverseLevel; right : UniverseLevel; };
enum LazyMode    := Synchronized + Publication + Unsynchronized;
enum Variance    := Invariant + Covariant + Contravariant;
enum Effect      := Side + Div + Exn + Ffi;
EffectSet        := Set<Effect>;

CoreLiteral := IntLit { bits : Int; suffix : String; }
             + FloatLit { value : Float64; width : UInt8; }
             + ExactLit { num : Int; den : Nat; }
             + BoolLit { value : Bool; } + CharLit { scalar : UInt32; }
             + StringLit { utf8 : String; } + UnitLit {};
CoreTypeOrVal := TypeArg { ty : CoreType; } + ValArg { expr : CoreExpr; }
               + ProjectedArg { variance : Variance; ty : CoreType; };
GenericParam  := { binder : BinderId; variance : Variance; kind : CoreType;
                   upper : List<CoreType>; lower : List<CoreType>;
                   witnesses : List<BinderId . CoreType>; };

CoreType :=
    UniverseType { isProp : Bool; level : UniverseLevel; }
  + PrimType     { sym : SymbolId; }
  + TypeVar      { binder : BinderId; }
  + ProductType  { fields : List<CoreType>; }
  + SumType      { variants : List<CoreType>; }
  + PiType       { params : List<BinderId . CoreType>; ret : CoreType; eff : EffectSet; }
  + ContextType  { fields : List<BinderId . CoreType . Bool>; } // Bool = isMut
  + SigmaType    { fields : List<BinderId . CoreType>; }
  + SealedType   { sym : SymbolId; variants : List<SymbolId>; }
  + IndType      { sym : SymbolId; levels : List<UniverseLevel>; args : List<CoreTypeOrVal>; }
  + AppType      { head : CoreType; args : List<CoreTypeOrVal>; }
  + PropType     { expr : CoreExpr; }
  + ExprType     { inner : CoreType; };

CorePattern :=
    WildPat     {}
  + BinderPat   { binder : BinderId; ty : CoreType; }
  + LitPat      { value : CoreLiteral; }
  + TypeTestPat { target : CoreType; }
  + DestructPat { ctor : SymbolId; subpats : List<CorePattern>;
                  refinements : List<BinderId . CoreType>; }
  + RangePat    { collection : CoreExpr; }
  + ExprPat     { value : CoreExpr; eq : CoreExpr; };
CoreBranch := { patterns : List<CorePattern>; guard : Option<CoreExpr>; body : CoreExpr; };
CoreCatch  := { binder : Option<BinderId>; exnType : CoreType; body : CoreExpr; };
CoreLValue := VarLVal { binder : BinderId; } + GlobalLVal { sym : SymbolId; }
            + FieldLVal { receiver : CoreExpr; member : SymbolId; }
            + IndexLVal { receiver : CoreExpr; indices : List<CoreExpr>; };
InitPlan   := { topoOrder : List<BinderId>; deps : List<BinderId . List<BinderId>>; };
Member     := { binder : BinderId; ty : CoreType; isMut : Bool; isLazy : Bool;
                isLocal : Bool; init : Option<CoreExpr>; };

CoreStmt :=
    BindStmt      { binder : BinderId; ty : CoreType; init : CoreExpr; }
  + MutBindStmt   { binder : BinderId; ty : CoreType; init : CoreExpr; }
  + LazyBindStmt  { binder : BinderId; ty : CoreType; mode : LazyMode; thunk : CoreExpr; }
  + MultiBindStmt { binders : List<BinderId . CoreType>; isMut : Bool; lazy : Option<LazyMode>;
                    init : CoreExpr; }
  + MutAssignStmt { target : CoreLValue; value : CoreExpr; }
  + ReturnStmt    { value : Option<CoreExpr>; }
  + BreakStmt     { label : Option<BinderId>; }
  + ContinueStmt  { label : Option<BinderId>; }
  + ThrowStmt     { exn : CoreExpr; }
  + ExprStmt      { expr : CoreExpr; }
  + DeclStmt      { decl : CoreDecl; };

CoreDecl :=
    ValDecl      { sym : SymbolId; isLocal : Bool; params : List<GenericParam>; ty : CoreType; init : CoreExpr; }
  + MutDecl      { sym : SymbolId; isLocal : Bool; ty : CoreType; init : CoreExpr; }
  + LazyDecl     { sym : SymbolId; isLocal : Bool; mode : LazyMode; ty : CoreType; thunk : CoreExpr; }
  + TypeDecl     { sym : SymbolId; isLocal : Bool; params : List<GenericParam>; body : CoreType; }
  + TemplateDecl { sym : SymbolId; isLocal : Bool; params : List<GenericParam>; members : List<Member>; }
  + SealedDecl   { sym : SymbolId; isLocal : Bool; params : List<GenericParam>; variants : List<SymbolId>; }
  + EnumDecl     { sym : SymbolId; isLocal : Bool; variants : List<SymbolId>; }
  + AxiomDecl    { sym : SymbolId; isLocal : Bool; params : List<GenericParam>; prop : CoreType; }
  + UsingDecl    { isLocal : Bool; target : SymbolId; };

CoreModule := { pkg : String; decls : List<CoreDecl>; script : List<CoreStmt>; };

CoreExpr :=
    VarExpr         { binder : BinderId; sym : Option<SymbolId>; }
  + LitExpr         { value : CoreLiteral; }
  + CallExpr        { callee : CoreExpr; typeArgs : List<CoreTypeOrVal>;
                      witnessArgs : List<CoreExpr>; args : List<CoreExpr>; }
  + InstantiateExpr { callee : CoreExpr; typeArgs : List<CoreTypeOrVal>; }
  + LambdaExpr      { params : List<BinderId . CoreType>; witnessParams : List<BinderId . CoreType>;
                      retType : CoreType; body : CoreExpr; }
  + CtxConstruct    { template : SymbolId; typeArgs : List<CoreTypeOrVal>;
                      plan : InitPlan; slots : List<BinderId . CoreExpr>; }
  + CtxLiteral      { members : List<Member>; decls : List<CoreDecl>; }
  + ProjectExpr     { receiver : CoreExpr; member : SymbolId; }
  + ProdProjExpr    { value : CoreExpr; index : Nat; }
  + InjectExpr      { parent : SymbolId; variant : SymbolId; value : CoreExpr; }
  + ListExpr        { elements : List<CoreExpr>; }
  + BlockExpr       { stmts : List<CoreStmt>; result : CoreExpr; }
  + IfExpr          { cond : CoreExpr; thenBr : CoreExpr; elseBr : CoreExpr; }
  + WhenExpr        { scrutinee : CoreExpr; branches : List<CoreBranch>; }
  + LoopExpr        { label : Option<BinderId>; cond : CoreExpr; body : CoreExpr; }
  + TryExpr         { body : CoreExpr; catches : List<CoreCatch>; finallyBr : Option<CoreExpr>; }
  + MutAssignExpr   { target : CoreLValue; value : CoreExpr; }
  + LazyInitExpr    { mode : LazyMode; thunk : CoreExpr; }
  + TypeTestExpr    { value : CoreExpr; target : CoreType; }
  + QuoteExpr       { inner : CoreExpr; }
  + SpliceExpr      { metaExpr : CoreExpr; }
  + ExternCall      { abi : String; symbol : String; args : List<CoreExpr>; };
```

| \begin{table}[htbp]    **Surface Production** | **Canonical Target** | **Desugaring Rule** |
| --- | --- | --- |
| `operatorChain`, `juxtaChain`, `circumfixExpr` | `CallExpr` | Pass 2 resolves notation targets, inserts `typeArgs` and `witnessArgs`. |
| `for (x in iter) body;` | `BlockExpr` + `LoopExpr` | Desugars to \texttt{it := iter.iterator\{\}; while (it.hasNext\{\}) \{ x := it.next\{\}; body; \};}. |
| \texttt{local \{ items \};} | Flattened `CoreDecl`s | Sets `isLocal := true` on every direct declaration in enclosing module/context. |
| `A . B` / `A + B` (in `typeExpr`) | `ProductType` / `SumType` | Direct canonical type constructors. |
| \texttt{quote \{ e \}} / \texttt{splice \{ m \}} | `QuoteExpr` / `SpliceExpr` | Hygienic AST quotation and stage-0 splice insertion. |
| \end{table} |  |  |

### Production-by-Production Mapping

| Parser production (alternative) | Canonical node or desugaring |
| --- | --- |
| `deduktFile`, `topItem` | `CoreModule`; an `UnnamedContext` contributes declarations to `decls` and statements to `script` |
| `packageStatement`, `qualifiedName` | `CoreModule.pkg`; resolved `SymbolId` |
| `statement`, `annotation` | annotations set `EffectSet`, `LazyMode` or diagnostics; no node |
| `localBlock(Item)`, `usingStatement` | flattened with `isLocal`; `UsingDecl` |
| `axiomDeclaration` | one `AxiomDecl` per name |
| `definitionStatement` | `Val/Mut/Lazy` `Decl` or `BindStmt`; type definitions give `TemplateDecl`, `TypeDecl`, `SealedDecl`, `EnumDecl` |
| `abstractDeclaration` | a `Member` without `init`; outside a context or signature it is an error |
| `mutationStatement`, `assignableTarget` | `MutAssignStmt` with a `CoreLValue` |
| `returnStatement`, `jumpStatement` | `ReturnStmt`, `BreakStmt`, `ContinueStmt`, `ThrowStmt` |
| `expressionStatement` | `ExprStmt`, or the block result |
| `header(WithConstraint)`, `nameList`, `binderName`, `genericParams`, `genericParam`, `varianceModifier`, `constraint`, `constraintOp`, `constraintList` | binders and `GenericParam`. Several names give `MultiBindStmt` (at top level, a temporary `ValDecl` and `ProdProjExpr` declarations) |
| `typeExpr`, `quantifiedProp` | `forall`: `PiType`; `exists`: `IndType Exists` |
| `functionType` (3 alternatives), `namedParam` | `PiType`; non-function falls through |
| `relationType`, `relationOp` | `PropType` of the relation |
| `sumType`, `productType` | `SumType`, `ProductType` |
| `typeAtom` | grouping; unit; `PrimType`, `TypeVar`, `AppType`, `IndType`; literal `ValArg`; `ContextType`, or `SigmaType` when a later field mentions an earlier one |
| `typeArgs`, `typeArg`, `typeArgExpr` | `CoreTypeOrVal` |
| `expr`: `inspectionExpr` | `ListExpr` of `CtxConstruct` of `NotationInfo` or `NotationDetail`, compile-time only |
| `operatorChain`, `chainSeparator`, `operatorToken`, `juxtaChain` | `CallExpr`; `&&`, `\|\|` to `IfExpr`; `is T` to `TypeTestExpr`; `a in b` to the call \texttt{b.contains\{a\}} |
| `postfixExpr`, `postfixSuffix` | member: `ProjectExpr`; call: `CallExpr` or `CtxConstruct`; index and script: `CallExpr`; a type-argument suffix without a call: `InstantiateExpr`; a constructor used as a function value: `LambdaExpr` around `CtxConstruct` |
| `attachment`, `scriptTarget`, `indexSuffix`, `callArgs`, `argList`, `callArg` | arguments. Named arguments out of parameter order are first bound to temporaries in source order in a `BlockExpr` |
| `primaryExpr`: literal, identifier, macro symbol | `LitExpr`, `VarExpr` |
| `primaryExpr`: parentheses | transparent |
| `chainSegment` and backtick | each segment elaborated alone, then `[ELAB-JUX-001]`; no node |
| `notationDeclaration` | no node; an entry of the notation pool |
| `anonymousFuncExpr`, `quoteExpr`, `spliceExpr` | `LambdaExpr`, `QuoteExpr`, `SpliceExpr` |
| `doBlockExpr`, `block` | `BlockExpr` or `CtxLiteral` (`[PAR-BLOCK-001]`) |
| `circumfixExpr` | `CallExpr` of the circumfix notation |
| `braceExpr`, `listLiteral` | `ListExpr` |
| `ifExpr` | `IfExpr`; a missing `else` is unit |
| `whenExpr` with subject, `whenBranch` | `WhenExpr`; `else` is a `WildPat` branch |
| `whenExpr` without subject | nested `IfExpr`: each pattern MUST be an expression of type `Bool`; comma means `\|\|` |
| `pattern`, `patternList` | `WildPat`, `TypeTestPat`, `RangePat`, `DestructPat` (`[PAT-CTOR-001]`), `LitPat`, `BinderPat` or `ExprPat` (`[EXPR-PAT-001]`) |
| `loopStatement` | `while`: `LoopExpr`; `for`: `BlockExpr` binding the iterator, then `LoopExpr` |
| `tryExpr`, `catchClause`, `finallyClause` | `TryExpr`, `CoreCatch` (`_` gives no binder) |
| `literal` | `CoreLiteral`; exact and `Nat` values are carried in `IntLit` |

### Pattern Rules

(dk-rule-pat-ctor-001)=
- `[PAT-CTOR-001]` A simple or qualified name that resolves to a variant with no fields is \texttt{DestructPat\{ctor, [], []\}} and counts towards exhaustiveness. This rule takes precedence over `[PAT-EXPR-001]`.

(dk-rule-pat-range-001)=
- `[PAT-RANGE-001]` **Range-pattern protocol.** `in e` requires only a member `contains : (x : S) -> Bool` on the type of `e`; it matches when the call returns `true`. It does not count towards exhaustiveness.

(dk-rule-pat-range-002)=
- `[PAT-RANGE-002]` A collection MAY also offer iteration, bounds or exhaustiveness information. None is required, and none changes what `in` matches.

(dk-rule-pat-expr-001)=
- `[PAT-EXPR-001]` An expression pattern `e : S` requires `EqDec<S>`; it matches when `scrutinee == e`. It does not count towards exhaustiveness. `e` is evaluated each time the pattern is tested.

(dk-rule-pat-multi-001)=
- `[PAT-MULTI-001]` All patterns of one branch MUST bind the same names with definitionally equal types.

### Typing Rules for Canonical Nodes

The judgement is $\Gamma;\Lambda;R\vdash e:T\,!\,\varepsilon$, under a global environment and level constraints $\Phi$: $\Gamma$ variables (with \textsf{mut} marks), $\Lambda$ enclosing loop labels, $R$ the enclosing return type or none. $\Gamma;\Lambda;R$ are omitted when unchanged. Canonical trees are fully explicit, so these rules synthesize; subtyping appears only as $T\preceq U$, after all injections and coercions have been materialized.
\small

| Node | Premises $\Rightarrow$ type, effect |
| --- | --- |
| VarExpr | $x{:}T\in\Gamma$ or $c{:}T$ global $\Rightarrow T$, $\emptyset$ (\textsf{div}, \textsf{exn} when forcing `lazy`) |
| LitExpr | literal $\ell$ with type $T_\ell$ (`[TYPE-LIT-001/002]`) $\Rightarrow T_\ell$, $\emptyset$ |
| CallExpr | $f:\Pi\bar p.\,\bar W\Rightarrow(\bar x{:}\bar A)\xrightarrow{\varepsilon_f}B$; $\bar\tau:\bar p$; $\bar w:\bar W[\bar\tau]$; $a_i:A_i[\bar\tau,\bar a_{<i}]$ $\Rightarrow B[\bar\tau,\bar a]$, $\varepsilon_f\cup\bigcup\varepsilon_i$ |
| InstantiateExpr | $f:\Pi\bar p.\,T$, $\bar\tau:\bar p$ $\Rightarrow T[\bar\tau]$, $\emptyset$ |
| LambdaExpr | $\Gamma,\bar w,\bar x{:}\bar A;\emptyset;B\vdash b:B\,!\,\varepsilon_b$ $\Rightarrow\bar W\Rightarrow(\bar x{:}\bar A)\xrightarrow{\varepsilon_b}B$, $\emptyset$ |
| CtxConstruct | template $C$; each abstract member supplied, $s_j:T_j$ in `InitPlan` order $\Rightarrow C[\bar\tau]$, union of initializer effects |
| CtxLiteral | members typed in order, $\Gamma_{i-1}\vdash e_i:T_i$ $\Rightarrow\{\overline{x_i:T_i}\}$ (non-local), union |
| ProjectExpr | $c:C\,!\,\varepsilon$, public $m:T\in C$ $\Rightarrow T[c/\mathsf{self}]$, $\varepsilon$; if $T$ depends on $\mathsf{self}$, $c$ MUST be a value or be bound first |
| ProdProjExpr | $v:T_1\times\cdots\times T_n\,!\,\varepsilon$, $i<n$ $\Rightarrow T_{i+1}$, $\varepsilon$ |
| InjectExpr | $v:V\,!\,\varepsilon$, $V$ a variant of $S$ $\Rightarrow S$, $\varepsilon$ |
| ListExpr | $e_i:T$ $\Rightarrow`List<`T`>`$, union |
| BlockExpr | $\Gamma_{i-1}\vdash s_i\dashv\Gamma_i$, $\Gamma_n\vdash r:T$ $\Rightarrow T$, union; $T$ MUST NOT mention block binders |
| IfExpr | $c:`Bool`$, $b_1:T$, $b_2:T$ $\Rightarrow T$, union |
| WhenExpr | $s:S$; $p_i:S\dashv\Delta_i$; $\Delta_i\vdash g_i:`Bool`$; $\Delta_i\vdash b_i:T$; exhaustive or `MatchError` (\textsf{exn}) $\Rightarrow T$, union |
| LoopExpr | $c:`Bool`$; $\Lambda,L\vdash b:`Unit`$ $\Rightarrow`Unit`$, union $\cup\{\mathsf{div}\}$ |
| TryExpr | $b:T\,!\,\varepsilon_b$; $E_i<:`Throwable`$; $x_i{:}E_i\vdash h_i:T$; $f:`Unit`$ $\Rightarrow T$, union; \textsf{exn} of $b$ is removed iff a catch of `Throwable` exists |
| MutAssignExpr | target $\mathsf{mut}\,T$ (or `set` exists), $v:T$ $\Rightarrow`Unit`$, union; $\cup\{\mathsf{side}\}$ if the target is not local to the function |
| LazyInitExpr | $e:T$ $\Rightarrow T$ (deferred), $\emptyset$; effects of $e$ are charged to each read |
| TypeTestExpr | $v:S\,!\,\varepsilon$, $U$ a type $\Rightarrow`Bool`$, $\varepsilon$ |
| QuoteExpr | `[KERN-QUOTE-002]`; $e:T$ under typed holes $\Rightarrow`Expr<`T`>`$, effects of splices |
| SpliceExpr | inside a quotation only: $m:`Expr<`A`>`$ $\Rightarrow A$, $\varepsilon_m$; else `E4045` |
| ExternCall | declared signature; $a_i:A_i$ $\Rightarrow B$, $\{\mathsf{side},\mathsf{div},\mathsf{exn},\mathsf{ffi}\}$ |

### Statements, L-values, Patterns, Declarations

$$
\frac{e:T\,!\,\varepsilon}{\Gamma\vdash\texttt{BindStmt}(x,T,e)\dashv\Gamma,x{:}T}
$$

$$
\frac{e:T}{\Gamma\vdash\texttt{MutBindStmt}(x,T,e)\dashv\Gamma,\mathsf{mut}\,x{:}T}\quad
\frac{e:T}{\Gamma\vdash\texttt{LazyBindStmt}(x,T,e)\dashv\Gamma,x{:}T}
$$

$$
\frac{e:T_1\times\cdots\times T_n\quad T_i<:U_i}{\Gamma\vdash\texttt{MultiBindStmt}(\overline{x_i{:}U_i},e)\dashv\Gamma,\overline{x_i{:}U_i}}
$$

$$
\frac{e:R}{\Gamma;\Lambda;R\vdash\texttt{ReturnStmt}(e)\dashv\Gamma}\qquad
\frac{L\in\Lambda}{\Gamma;\Lambda;R\vdash\texttt{Break/ContinueStmt}(L)\dashv\Gamma}
$$

$$
\frac{e:E\quad E<:\texttt{Throwable}}{\Gamma\vdash\texttt{ThrowStmt}(e)\dashv\Gamma}\qquad
\frac{e:T}{\Gamma\vdash\texttt{ExprStmt}(e)\dashv\Gamma}\qquad
\frac{\Gamma\vdash d\ \mathsf{ok}}{\Gamma\vdash\texttt{DeclStmt}(d)\dashv\Gamma,\mathrm{sig}(d)}
$$

`MutAssignStmt` is typed as `MutAssignExpr`. An L-value has type $\mathsf{mut}\,T$: `VarLVal` and `GlobalLVal` name a `mut` binding, `FieldLVal` a `mut` field, `IndexLVal` requires `set`. Patterns $p:S\dashv\Delta$: `WildPat` binds nothing; `BinderPat` binds $x{:}S$; `LitPat` needs the literal to check at $S$; `TypeTestPat` needs a type $U$ and refines to $U$; `DestructPat` needs a constructor of $S$, types its subpatterns at the field types and records index refinements; `RangePat` needs `contains`; `ExprPat` needs $e:S$ and $`EqDec<`S`>`$. Declarations: $d\ \mathsf{ok}$ requires well-formed generic parameters and types (formation rules of Chapters `§ch:universes` and `§ch:calculus`); `ValDecl`, `MutDecl`, `LazyDecl` check `init` at `ty`; `TemplateDecl` checks members in order; `SealedDecl` and `EnumDecl` check variants, variance and positivity; `AxiomDecl` requires `prop : Prop`; `UsingDecl` requires an accessible target.

### Runtime, Profile and Kernel Status

| Nodes | Profile | Kernel | Restrictions and obligations |
| --- | --- | --- | --- |
| `VarExpr`, `LitExpr`, `CallExpr`, `InstantiateExpr`, `LambdaExpr` | Core | yes | a kernel call needs a `@total` callee; floating literals are opaque; no kernel use of `mut` or `lazy` variables |
| `CtxConstruct`, `CtxLiteral`, `ProjectExpr`, `ProdProjExpr`, `InjectExpr`, `ListExpr` | Core | yes | no `mut` or `lazy` members in the kernel; `O-VARIANT` |
| `BlockExpr`, `BindStmt`, `MultiBindStmt` | Core | as `let` | only immutable, non-lazy bindings and a result |
| `IfExpr`, `WhenExpr` | Core | translated | `[TRAN-WHEN-*]`; exhaustive; `O-TRAN` |
| `LoopExpr`, `TryExpr`, `MutAssignExpr`, `LazyInitExpr`, `TypeTestExpr`, `MutBindStmt`, `LazyBindStmt`, `MutAssignStmt`, jump and `ThrowStmt` | Core | no | `E6003` in proof terms |
| `QuoteExpr`, `SpliceExpr` | Proof | quotation | `[KERN-QUOTE-002]` |
| `ExternCall` | Core | no | `[INTF-FFI-001]` |
| `DeclStmt`, `ExprStmt` | Core | by content | as their content |
| `AxiomDecl` | Proof | yes | audited (`[PROOF-AX-001]`) |
| `MutDecl`, `LazyDecl`, `UsingDecl` | Core | no | `UsingDecl` is resolved before the kernel |
| other `CoreDecl` | Core | yes | positivity, levels, variance |

Runtime behaviour is Sections `§sec:opsem-full`–`§sec:opsem-lazy`. Types in universe `Prop` are erased. `ExprType` values and `QuoteExpr` are available in `Proof` as specified in Chapter `§ch:symbolic`.

## Foreign Function Interface (FFI) Safety Boundary

(dk-rule-intf-ffi-001)=
- `[INTF-FFI-001]` External native functions declared via \texttt{@extern\{abi := "C", symbol := "..."\}} MUST be treated as non-`@pure`, non-`@total`, and outside the trusted proof kernel. Calling an `@extern` function inside a `@pure` or `@total` context is a compile-time error (`E7001`).
