# Appendix B: ANTLR4 Parser Grammar (\texttt{DeduKtParser.g4

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Appendices
```

)}

```antlr
/*
 * DeduKtParser.g4 -- Pass-1 grammar, DeduKt 0.9 draft.
 */

parser grammar DeduKtParser;

options {
    tokenVocab = DeduKtLexer;
}

// ============================================================================
// 1. Compilation Unit & Package Header
// ============================================================================

deduktFile
    : topItem* EOF
    ;

// Input is a whole .dk file with ignored text removed ([SRC-REG-*]).
topItem
    : block SEMI?                                                    # UnnamedContext
    | statement                                                      # HeadedItem
    ;

packageStatement
    : PACKAGE qualifiedName SEMI
    ;

qualifiedName
    : IDENT DOT_NAME*
    ;

// ============================================================================
// 2. Statements & Modifiers (PAR-07: bare `x;` is strictly expressionStatement)
// ============================================================================

statement
    : packageStatement
    | annotation* localBlock
    | annotation* usingStatement
    | annotation* axiomDeclaration
    | annotation* definitionStatement
    | annotation* abstractDeclaration
    | annotation* mutationStatement
    | annotation* returnStatement
    | annotation* loopStatement
    | annotation* jumpStatement
    | annotation* expressionStatement
    | annotation* notationDeclaration
    ;

localBlock
    : LOCAL LBRACE localBlockItem* RBRACE SEMI
    ;

localBlockItem
    : annotation* usingStatement
    | annotation* definitionStatement
    | annotation* abstractDeclaration
    | annotation* notationDeclaration
    ;

usingStatement
    : LOCAL? USING expr SEMI
    ;

// [PATL-DECL-001] Surface pattern (right) for a target (left).
notationDeclaration
    : LOCAL? NOTATION genericParams? postfixExpr EQ operatorChain (IF LPAREN expr RPAREN)? SEMI
    ;

axiomDeclaration
    : LOCAL? AXIOM headerWithConstraint SEMI
    ;

definitionStatement
    : LOCAL? (LAZY | MUT)? (SEALED | ENUM)? header WALRUS expr SEMI
    ;

abstractDeclaration
    : LOCAL? MUT? (SEALED | ENUM)? headerWithConstraint SEMI
    ;

mutationStatement
    : assignableTarget MUT_ASSIGN expr SEMI
    ;

assignableTarget
    : IDENT (DOT_NAME | indexSuffix)*
    ;

returnStatement
    : RETURN expr? SEMI
    ;

jumpStatement
    : BREAK (LBRACE IDENT RBRACE)? SEMI
    | CONTINUE (LBRACE IDENT RBRACE)? SEMI
    | THROW expr SEMI
    ;

expressionStatement
    : expr SEMI
    ;

// ============================================================================
// 3. Annotations
// ============================================================================

annotation
    : AT IDENT callArgs?
    ;

// ============================================================================
// 4. Headers, Generics & Constraints (PAR-06: `&` joins multiple constraints)
// ============================================================================

header
    : nameList genericParams? constraint*
    ;

headerWithConstraint
    : nameList genericParams? constraint+
    ;

nameList
    : binderName (COMMA binderName)*
    ;

binderName
    : IDENT
    | UNDERSCORE
    ;

genericParams
    : LANGLE genericParam (COMMA genericParam)* COMMA? RANGLE
    ;

genericParam
    : varianceModifier? nameList constraint*
    ;

varianceModifier
    : IN
    | OUT
    ;

constraint
    : constraintOp constraintList
    ;

constraintOp
    : COLON
    | DOUBLE_COLON
    | SUBTYPE
    | SUPERTYPE
    ;

constraintList
    : typeExpr (AMP typeExpr)*
    ;

// ============================================================================
// 5. Type & Proposition Expressions (PAR-01) and Unambiguous typeArg
// ============================================================================

typeExpr
    : quantifiedProp
    | annotation* functionType   // [EFF-TYPE-001] effect contract
    ;

quantifiedProp
    : (FORALL | EXISTS) LPAREN namedParam (COMMA namedParam)* RPAREN COMMA typeExpr
    ;

functionType
    : LPAREN namedParam (COMMA namedParam)* RPAREN ARROW typeExpr    # DependentFunctionType
    | relationType ARROW typeExpr                                    # SimpleFunctionType
    | relationType                                                   # NonFunctionType
    ;

namedParam
    : binderName COLON typeExpr
    ;

relationType
    : sumType (relationOp sumType)?
    ;

relationOp
    : EQ
    | NEQ
    | LANGLE
    | RANGLE
    | LE
    | GE
    ;

sumType
    : productType (SYMBOL productType)*  // Pass 2 validates '+' for sum types
    ;

productType
    : typeAtom (DOT typeAtom)*
    ;

typeAtom
    : LPAREN typeExpr RPAREN                                         # GroupedType
    | LPAREN RPAREN                                                  # UnitType
    | qualifiedName typeArgs? callArgs?                              # NamedOrAppliedType
    | literal                                                        # LiteralTypeIndex
    | block                                                 # StructuralContextType
    ;

typeArgs
    : LANGLE typeArg (COMMA typeArg)* COMMA? RANGLE
    ;

// Normative Pass-1 generic argument rule ([PAR-TARG-002]):
// Exclusively type-only forms match explicitly; remaining forms parse
// deterministically as `UnresolvedOrArrowArg` and are resolved in Pass 2
// against the target `genericParam` declaration.
typeArg
    : varianceModifier typeExpr                                      # VarianceTypeArg
    | quantifiedProp                                                 # QuantifiedTypeArg
    | LPAREN namedParam (COMMA namedParam)* RPAREN ARROW typeExpr    # DependentArrowTypeArg
    | productType DOT typeAtom (DOT typeAtom)*                       # ProductTypeArg
    | annotation+ functionType                                       # EffectTypeArg
    | typeArgExpr (ARROW typeExpr)?                                  # UnresolvedOrArrowArg
    ;

// [PAR-TARG-001]: no relational or logical operators inside a generic argument.
typeArgExpr
    : juxtaChain (SYMBOL+ juxtaChain)*
    ;

// ============================================================================
// 6. Expressions (Pass-1 Precedence-Free Generic Surface Parse)
// ============================================================================

expr
    : inspectionExpr
    | operatorChain
    ;

inspectionExpr
    : operatorToken (QUESTION | DOUBLE_QUESTION)
    ;

operatorChain
    : chainSegment (BACKTICK chainSegment)*   // [PATL-TICK-001] sequential _-binding chain
    ;

chainSegment
    : operatorToken* juxtaChain (chainSeparator juxtaChain)* operatorToken*
    ;

chainSeparator
    : operatorToken+
    | IS typeExpr
    | IN
    ;

juxtaChain
    : postfixExpr+
    ;

operatorToken
    : SYMBOL attachment*
    | EQ
    | EQEQ
    | NEQ
    | LE
    | GE
    | LANGLE
    | RANGLE
    | AND_AND
    | OR_OR
    | MACRO_SYM attachment*
    ;

// ============================================================================
// 7. Postfix Chaining (Binds Tighter Than Any Infix/Prefix Operator)
// ============================================================================

postfixExpr
    : primaryExpr postfixSuffix*
    ;

postfixSuffix
    : DOT_NAME                       # MemberAccessSuffix
    | typeArgs                       # TypeArgsSuffix
    | callArgs                       # CallArgsSuffix
    | indexSuffix                    # IndexAccessSuffix
    | attachment                     # ScriptAttachmentSuffix
    ;

attachment
    : SUBSCRIPT_OPEN argList? RBRACE   # SubscriptAttachment
    | SUPERSCRIPT_OPEN argList? RBRACE # SuperscriptAttachment
    ;

indexSuffix
    : LBRACK expr (COMMA expr)* COMMA? RBRACK
    ;

callArgs
    : LBRACE argList? RBRACE
    ;

argList
    : callArg (COMMA callArg)* COMMA?
    ;

callArg
    : IDENT WALRUS expr              # NamedArgument
    | expr                           # PositionalArgument
    ;

// ============================================================================
// 8. Primary Expressions, Quotation, Splicing, Contexts, Blocks & Lists
// ============================================================================

primaryExpr
    : anonymousFuncExpr              # AnonymousFuncPrimaryExpr
    | quoteExpr                      # QuotePrimaryExpr
    | spliceExpr                     # SplicePrimaryExpr
    | doBlockExpr                    # DoBlockPrimaryExpr
    | circumfixExpr                  # CircumfixPrimaryExpr
    | literal                        # LiteralExpr
    | IDENT                          # IdentExpr
    | UNDERSCORE                     # PipePlaceholderExpr
    | MACRO_SYM                      # MacroSymExpr
    | LPAREN expr RPAREN             # ParenExpr
    | braceExpr                      # BracePrimaryExpr
    | ifExpr                         # IfPrimaryExpr
    | whenExpr                       # WhenPrimaryExpr
    | tryExpr                        # TryPrimaryExpr
    ;

anonymousFuncExpr
    : LPAREN (namedParam (COMMA namedParam)*)? RPAREN ARROW typeExpr WALRUS block
    ;

quoteExpr
    : QUOTE LBRACE expr RBRACE
    ;

// Revision 5: Surface syntax corresponding 1-to-1 to Canonical AST `SpliceExpr`
spliceExpr
    : SPLICE LBRACE expr RBRACE
    ;

doBlockExpr
    : DO block
    ;

circumfixExpr
    : PIPE expr PIPE                                                 # BarCircumfix
    | NORM_DELIM expr NORM_DELIM                                     # NormCircumfix
    | LANGLE_BRACK expr (COMMA expr)* RANGLE_BRACK                   # AngleCircumfix
    ;

braceExpr
    : block
    | listLiteral
    ;

// One syntax for context literals and expression blocks; Pass 2 classifies ([PAR-BLOCK-001]).
block
    : LBRACE statement* RBRACE
    ;

listLiteral
    : LBRACE COMMA RBRACE                                            # EmptyListLiteral
    | LBRACE expr COMMA (expr (COMMA expr)* COMMA?)? RBRACE          # NonEmptyListLiteral
    ;

// ============================================================================
// 9. Control Flow Expressions & Statements (Rev 5: labeled loops & `_` catch)
// ============================================================================

ifExpr
    : IF LPAREN expr RPAREN block (ELSE (ifExpr | block))?
    ;

whenExpr
    : WHEN (LPAREN expr RPAREN)? LBRACE whenBranch* RBRACE
    ;

whenBranch
    : pattern (COMMA pattern)* (IF expr)? ARROW (block | expr) SEMI
    | ELSE ARROW (block | expr) SEMI
    ;

pattern
    : UNDERSCORE                                                     # WildcardPattern
    | IS typeExpr                                                    # TypeTestPattern
    | IN expr                                                        # RangeTestPattern
    | qualifiedName LBRACE patternList? RBRACE                       # DestructurePattern
    | literal                                                        # LiteralPattern
    | IDENT                                                          # BinderOrConstPattern
    | expr                                                           # ExprPattern
    ;

patternList
    : pattern (COMMA pattern)* COMMA?
    ;

loopStatement
    : (IDENT COLON)? WHILE LPAREN expr RPAREN block SEMI                                      # WhileLoop
    | (IDENT COLON)? FOR LPAREN binderName (COLON typeExpr)? IN expr RPAREN block SEMI        # ForLoop
    ;

tryExpr
    : TRY block catchClause* finallyClause?
    ;

// Revision 5: Uses `binderName` so both `catch (e : E)` and `catch (_ : Throwable)` are valid
catchClause
    : CATCH LPAREN binderName COLON typeExpr RPAREN block
    ;

finallyClause
    : FINALLY block
    ;

// ============================================================================
// 10. Constant Literals
// ============================================================================

literal
    : INT_LITERAL
    | HEX_LITERAL
    | OCT_LITERAL
    | BIN_LITERAL
    | FLOAT_LITERAL
    | CHAR_LITERAL
    | STRING_LITERAL
    | MULTILINE_STRING
    | TRUE
    | FALSE
    ;
```
