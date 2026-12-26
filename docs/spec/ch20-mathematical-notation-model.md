# Chapter 20: Mathematical Notation Model

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Mathematical Notation and Elaboration
```

DeduKt separates **surface mathematical syntax** from **semantic functions** and **algebraic laws**. Notations are ordinary context instances declared with standard core types.

## Core Notation Types: `Fixity
, `Precedence`, and `Notation``

```dedukt
enum Fixity := Prefix + InfixLeft + InfixRight + InfixNonAssoc
             + Postfix + Circumfix + Subscript + Superscript + Juxtapose;

Precedence := {
    name   : String;
    higher : List<Precedence>; // this precedence binds tighter than each entry
    lower  : List<Precedence>; // this precedence binds looser than each entry
};

Notation<F> := {
    symbol     : String;       // e.g. "+", "*", "\nabla", "|_|", "juxta"
    fixity     : Fixity;
    precedence : Precedence;
    target     : F;            // canonical function or constructor
};
```

(dk-rule-not-fix-001)=
- `[NOT-FIX-001]` **Algebraic associativity vs.\ syntactic fixity:** A mathematical property `:: Associative` (proving $(a \oplus b) \oplus c = a \oplus (b \oplus c)$) does *not* grant syntactic grouping. Every infix notation MUST declare an explicit syntactic `Fixity` (`InfixLeft`, `InfixRight`, or `InfixNonAssoc`).

(dk-rule-not-prec-001)=
- `[NOT-PREC-001]` **Precedence partial order:** Precedence forms a strict partial order $(\mathcal{P}, \prec)$ induced by the transitive closure of `higher` and `lower` edges in active scope. If the induced relation contains a cycle ($p \prec p$), elaboration MUST reject the scope with a precedence-cycle error (`E5001`).

(dk-rule-not-prec-002)=
- `[NOT-PREC-002]` Two operators whose precedences are incomparable in $(\mathcal{P}, \prec)$ MUST NOT be mixed unparenthesized in the same chain; doing so is a compile-time ambiguity error (`E5002`) requiring explicit parentheses.

(dk-rule-not-eq-001)=
- `[NOT-EQ-001]` The token `=` is reserved for built-in propositional equality (Chapter `§ch:propositions`) and MUST NOT be bound by a user `Notation` declaration (`E5003`).

## Pattern-Based Notation and Transformation

**Architectural Principle (O6, O13.5).** The Notation subsystem is strictly a surface-language interface to DeduKt's existing typed expression and symbolic transformation machinery; it does not constitute an independent symbolic computation system or rewriting engine. Notation declarations establish correspondences between surface patterns and existing typed expression structures; all semantic interpretation, type checking, and symbolic transformation remain governed by the underlying expression and type systems. Notation and symbolic computation share one matching and instantiation mechanism. Three notions are kept distinct: *pattern matching* decides whether a tree matches; *elaboration* produces canonical terms; *equality* is syntactic identity (same tree up to bound names), definitional equality $\equiv$ or propositional `=`.

### Declarations

```dedukt
notation partial{x, y} = ∂_{x} y;
notation<x : Index, y : Term> grad{x, y} = ∇_{x} y;
```

The left side is the *target* (canonical meaning), the right side the *surface* pattern. An optional `if (cond)` adds a compile-time predicate.

(dk-rule-patl-decl-001)=
- `[PATL-DECL-001]` The metavariables of a declaration are its generic parameters and every identifier of the surface pattern that resolves to nothing in the declaring scope. Other names are constants and match only the same resolved symbol.

(dk-rule-patl-decl-002)=
- `[PATL-DECL-002]` A metavariable constraint is a syntactic category (`Term`: any expression; `Name`: an identifier; `Literal`; `Index`: a name or integer literal in subscript or superscript position), a type (`x : T`), a property (`x :: P`) or a predicate in `if`.

(dk-rule-patl-decl-003)=
- `[PATL-DECL-003]` Each metavariable MUST occur exactly once in the target and at least once in the surface pattern (`E5010`). A constraint that cannot be evaluated at compile time is `E5011`.

### Matching

$\mathrm{match}(p,e,\sigma)$ proceeds left to right: an unbound metavariable binds $e$ if its constraints hold; a bound one requires $e$ to be syntactically identical to its binding; a constant requires the same symbol; a compound pattern requires the same node kind and arity and matches the children.

(dk-rule-patl-match-001)=
- `[PATL-MATCH-001]` A successful match $\sigma$ MUST satisfy $p\sigma = e$ syntactically.

(dk-rule-patl-match-002)=
- `[PATL-MATCH-002]` Matching operates on surface trees. A typed constraint is checked by elaborating the bound subtree; failure makes the pattern not match. Exhausted conversion fuel is `E4008`, not a failed match.

### Meaning Preservation

(dk-rule-patl-tran-001)=
- `[PATL-TRAN-001]` A notation changes representation only: the meaning of a matched surface form *is* the elaboration of the target instantiated with $\sigma$. It is type-checked like a written call; a notation cannot coerce or assert a proposition.

(dk-rule-patl-tran-002)=
- `[PATL-TRAN-002]` Bound subexpressions are evaluated once, in their surface order. When the target order differs, they are first bound to temporaries.

(dk-rule-patl-tran-003)=
- `[PATL-TRAN-003]` The target is not re-matched against notations; only the bound subtrees are elaborated, so expansion terminates.

### Activation

(dk-rule-patl-act-001)=
- `[PATL-ACT-001]` A notation is active in its declaring context and nested contexts. A notation of another context is active only after `using`. The `Core` operators are always active.

(dk-rule-patl-act-002)=
- `[PATL-ACT-002]` All active matching declarations are candidates and are resolved by type and most-specific selection; declaration order MUST NOT matter. A remaining tie is `E5008`.

### Backticks

- `[PATL-TICK-001]` A backtick (```) separates sequential expression branches: `e0 ` e1 ` \dots ` en` (resolving O13.6). Multiple backticks are permitted and associate left-to-right.

(dk-rule-patl-tick-002)=
- `[PATL-TICK-002]` Branches elaborate sequentially left-to-right. After branch $e_k$ is elaborated, its result is bound to the anonymous variable `_` for the remainder of the chain, inheriting the actual inferred type of that result; each subsequent backtick updates `_` to the latest result. Thus `A ` f(_) ` g(_)` elaborates as $D := A;\; E := f(D);\; F := g(E)$.

(dk-rule-patl-tick-003)=
- `[PATL-TICK-003]` Operators retain their original syntactic roles; a binary operator is never silently reinterpreted as a unary operator. If a continuation branch contains no explicit `_` and begins with an operator (e.g.\ `A + B ` + C`), Pass 2 supplies `_` as its left operand (`_ + C`).

(dk-rule-patl-tick-004)=
- `[PATL-TICK-004]` The backtick is completely erased during elaboration; no canonical AST node records it. Outside a backtick continuation branch or pattern, `_` remains a static error.

### Circumfix, Subscripts and Superscripts

(dk-rule-patl-fix-001)=
- `[PATL-FIX-001]` Circumfix and script forms have no special meaning of their own. `|v|`, \texttt{v_\{i\}} and \texttt{v^\{k\}} are surface trees matched by `notation` patterns or by `Notation` records with `Fixity.Circumfix`, `Subscript` or `Superscript`, under the rules above.

### Symbolic Transformation

(dk-rule-patl-sym-001)=
- `[PATL-SYM-001]` Symbolic rewriting applies the matching relation to `Expr<T>` values. It is an explicit computation: it is not a definitional reduction, not a kernel rule and not a proof.

(dk-rule-patl-sym-002)=
- `[PATL-SYM-002]` A rewrite's signature states what is preserved: its input and output `Expr` types state the type contract. Preservation of meaning is claimed only by an accompanying theorem. Unlike a notation, a rewrite MAY change type or meaning.

Obligations `O-PAT` (matching soundness) and `O-NOTATION` (type and meaning preservation). The surface syntax of standalone rewrite rules is not yet specified.

## Operator Inspection

(dk-rule-not-insp-001)=
- `[NOT-INSP-001]` `op?` has type `List<NotationInfo>` and `op??` has type `List<NotationDetail>`: the active declarations for `op`, in a deterministic order (scope tier, then source position). Because `?` is reserved for inspection, it is never a nullable-type suffix.

(dk-rule-not-insp-002)=
- `[NOT-INSP-002]` These are compile-time values: they MAY be consumed by compile-time evaluation and tooling; use in an executed position is `E4053`.

```dedukt
NotationInfo := {
    symbol     : String;
    fixity     : Fixity;
    precedence : Precedence;
    target     : SymbolRef;   // compile-time handle: { name : String }
    origin     : SymbolRef;   // declaring context
};
NotationDetail := {
    info           : NotationInfo;
    tighterThan    : List<Precedence>;
    looserThan     : List<Precedence>;
    parameterTypes : List<TypeRef>;  // compile-time handle: { name : String }
    resultType     : TypeRef;
    constraints    : List<TypeRef>;
};
```
