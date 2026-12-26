# Chapter 4: Surface Grammar and Syntax

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Programs, Declarations, and Modules
```

The complete normative ANTLR4 Pass-1 parser grammar is given in Appendix `§app:parser`. This chapter specifies the syntactic invariants and disambiguation rules that govern surface parsing.

## Two-Pass Parsing Architecture

Because DeduKt allows user-defined mathematical operators, fixities, precedences, circumfix delimiters, and juxtaposition to be declared in ordinary contexts, syntax analysis is strictly factored into two phases:
- **Pass 1 (Context-Free Surface Parse):** Parses the token stream into a Concrete Syntax Tree (CST) using `DeduKtParser.g4` without consulting symbol tables, types, or notation declarations. Operator chains and juxtaposed postfix terms are preserved flat.
- **Pass 2 (Type-Directed Elaboration):** Resolves names, builds the active notation pool, structures flat operator and juxtaposition chains according to `Fixity` and `Precedence` declarations, and emits a fully explicit canonical AST (Chapter `§ch:elaboration`).

(dk-rule-par-arch-001)=
- `[PAR-ARCH-001]` Pass 1 MUST NOT depend on semantic information, imported modules, or user-defined notations. Any file that fails Pass 1 is syntactically ill-formed regardless of imports.

## Compilation Units and Statements

A DeduKt compilation unit (`deduktFile`) consists of an optional `packageHeader` followed by zero or more `topLevelStatement`s. Every statement ends with a mandatory semicolon `;`.

(dk-rule-par-unit-001)=
- `[PAR-UNIT-001]` The Pass-1 input is a complete `.dk` file with ignored text removed by `[SRC-REG-007]`: a sequence of unnamed contexts and top-level declarations.

(dk-rule-par-stmt-001)=
- `[PAR-STMT-001]` An `abstractDeclaration` (a declaration without `:= expr`) MUST carry at least one constraint (`headerWithConstraint`). Consequently, a bare identifier statement `x;` MUST unconditionally parse as an `expressionStatement`, never as an untyped abstract declaration.

(dk-rule-par-stmt-002)=
- `[PAR-STMT-002]` A `definitionStatement` has the form `[local] [lazy | mut] [sealed | enum] header := expr;`. The modifiers `lazy` and `mut` are mutually exclusive; a binding cannot be both lazily initialized and mutable.

(dk-rule-par-stmt-003)=
- `[PAR-STMT-003]` A `mutationStatement` has the form `assignableTarget <- expr;`, where `assignableTarget` is an identifier followed by zero or more `.member` or `[index]` suffixes. Neither `=` nor `:=` may mutate an existing binding.

(dk-rule-par-stmt-004)=
- `[PAR-STMT-004]` An `axiomDeclaration` has the form `[local] axiom headerWithConstraint;` and is valid only under the `Proof` profile.

## Headers, Generics, and Constraints

A declaration header binds one or more names, optional generic parameters, and zero or more constraints:

```dedukt
f<T :: Field & Ordered, n : Nat> : (x : Vec<T, n>) -> T := { x[0]; };
```

(dk-rule-par-cons-001)=
- `[PAR-CONS-001]` Multiple constraints attached to the same constraint operator (`:`, `::`, `<:`, `:>`) MUST be joined with `&` (`constraintList := typeExpr (& typeExpr)*`). Commas exclusively separate distinct parameters or distinct names in a `nameList`.

(dk-rule-par-cons-002)=
- `[PAR-CONS-002]` A `genericParam` MAY specify a declaration-site variance modifier (`in` or `out`) before its `nameList`.

## Type and Proposition Expressions

(dk-rule-par-type-001)=
- `[PAR-TYPE-001]` The `typeExpr` production directly encompasses both computational types and logical propositions, including universal/existential quantifiers (`forall (x : A), P`, `exists (x : A), P`) and propositional relations (`=`, `!=`, `<`, `>`, `<=`, `>=`).

(dk-rule-par-type-002)=
- `[PAR-TYPE-002]` Type-level operator precedence from tightest to loosest is:
- `typeAtom`: parenthesized types, unit `()`, named/applied types \texttt{Q<args>\{args\}}, literal type indices, and structural context types.
- Product types: standalone `DOT` (`A . B`), left-associative.
- Sum types: `+` (`A + B`), left-associative (Pass 2 verifies that the symbol is `+`).
- Propositional relations: `=`, `!=`, `<`, `>`, `<=`, `>=` (non-associative).
- Quantifiers (`forall`, `exists`) and function arrows (`->`, right-associative).
  

## Expression Chains, Generic Arguments, Juxtaposition, and Circumfix

(dk-rule-par-op-001)=
- `[PAR-OP-001]` In Pass 1, an `operatorChain` is a `chainSegment`, optionally followed by one backtick and a second segment. A segment is any sequence of leading `operatorToken`s, alternating `juxtaChain` operands and `chainSeparator`s (one or more adjacent `operatorToken`s, `is typeExpr`, or `in`), and trailing `operatorToken`s. A `SYMBOL` operator token MAY carry script attachments.

(dk-rule-par-jux-001)=
- `[PAR-JUX-001]` Adjacent `postfixExpr` terms without an intervening operator form a `juxtaChain` (`postfixExpr+`): an ordered sequence of factors, not inherently a product. Pass 1 assigns it no meaning; Pass 2 does (`[ELAB-JUX-001]`).

(dk-rule-par-circ-001)=
- `[PAR-CIRC-001]` The delimiter pairs `|e|`, $\|`e`\|$ and $\langle`e1, e2, ...`\rangle$ are recognized by Pass 1 as `circumfixExpr`, because pairing them needs lexical knowledge. Pass 1 gives them no meaning; their interpretation comes from notation patterns (`[PATL-FIX-001]`).

(dk-rule-par-targ-001)=
- `[PAR-TARG-001]` A generic argument MUST NOT contain a relational or logical operator at its top level. Thus `a < b && c > d` is two comparisons and \texttt{f<Int>\{x\}} is a generic call. A compound value argument is parenthesized.

(dk-rule-par-targ-002)=
- `[PAR-TARG-002]` Pass 1 does not decide whether a generic argument is a type or a value; Pass 2 decides from the kind of the corresponding parameter.

## Braces, Calls, Contexts, Blocks, and Lists

(dk-rule-par-call-001)=
- `[PAR-CALL-001]` A brace form immediately following a postfix expression is a call or template construction.

(dk-rule-par-block-001)=
- `[PAR-BLOCK-001]` Elsewhere, a brace form containing statements (or empty) is a *block*. Pass 1 does not distinguish context literals from expression blocks. Pass 2 classifies a block as an *expression block* if it is the body of `if`, `else`, a `when` branch, `try`, `catch`, `finally`, a loop, `do` or an anonymous function, or if its expected type is a function type after unfolding aliases. Otherwise it is a *context literal*.

(dk-rule-par-block-002)=
- `[PAR-BLOCK-002]` For a definition with a multi-parameter or curried function type, the parameters named in the type are in scope in the body block.

(dk-rule-par-list-001)=
- `[PAR-LIST-001]` \texttt{\{,\}} is the empty list, \texttt{\{x,\}} a singleton and \texttt{\{x, y\}} a list. A value index such as a tensor shape uses the same syntax: \texttt{Tensor<Float64, \{n,\}>}.

(dk-rule-par-brace-001)=
- `[PAR-BRACE-001]` `E2004` applies exactly when the parser has identified a brace-delimited construct (block, context literal, list, call arguments, type argument shape or subscript) and its contents violate that construct's grammar, and no more specific code applies. \texttt{\{ x \}} is such an error. A missing closing brace at end of file (`E2002`), a missing `;` between statements (`E2001`) and an invalid statement in a `local` block (`E2003`) are not `E2004`.

(dk-rule-par-diag-001)=
- `[PAR-DIAG-001]` When several parser codes apply to one error, the most specific one MUST be reported; `E2000` is the generic syntax error.

(dk-rule-par-lex-001)=
- `[PAR-LEX-001]` `a<-1` is a mutation. A comparison with a negated operand requires a space: `a < -1`.

(dk-rule-par-wild-001)=
- `[PAR-WILD-001]` `_` is valid only in pattern positions: `when` patterns, destructuring subpatterns, `catch` binders and notation patterns. It is not a `primaryExpr`; in expression position it is a syntax error (`E2005`) and it has no canonical form.

(dk-rule-par-eff-001)=
- `[PAR-EFF-001]` Annotations MAY precede a function type where a type is expected (`f : @pure (x : A) -> B`); see `[EFF-TYPE-001]`. An effect annotation on a type that is not a function type is `E7002`.
