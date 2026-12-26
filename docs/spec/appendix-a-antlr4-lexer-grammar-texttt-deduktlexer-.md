# Appendix A: ANTLR4 Lexer Grammar (\texttt{DeduKtLexer.g4

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Appendices
```

)}

```antlr
/*
 * DeduKtLexer.g4 -- DeduKt 0.9 draft.
 * Source is NFC-normalized (outside literals) before tokenization.
 */

lexer grammar DeduKtLexer;

// ============================================================================
// 1. Whitespace and Comments (Hidden Channel)
// ============================================================================

DOC_COMMENT
    : '/**' ( DOC_COMMENT | BLOCK_COMMENT | . )*? '*/' -> channel(HIDDEN)
    ;

BLOCK_COMMENT
    : '/*' ( BLOCK_COMMENT | . )*? '*/' -> channel(HIDDEN)
    ;

LINE_COMMENT
    : '//' ~[\r\n]* -> channel(HIDDEN)
    ;

WS
    : [ \t\r\n\u000C]+ -> channel(HIDDEN)
    ;

// ============================================================================
// 2. Reserved Hard Keywords
// ============================================================================

PACKAGE     : 'package' ;
USING       : 'using' ;
LOCAL       : 'local' ;
LAZY        : 'lazy' ;
MUT         : 'mut' ;
RETURN      : 'return' ;

IF          : 'if' ;
ELSE        : 'else' ;
WHEN        : 'when' ;
WHILE       : 'while' ;
FOR         : 'for' ;
IN          : 'in' ;
IS          : 'is' ;
BREAK       : 'break' ;
CONTINUE    : 'continue' ;

TRY         : 'try' ;
CATCH       : 'catch' ;
FINALLY     : 'finally' ;
THROW       : 'throw' ;

SEALED      : 'sealed' ;
ENUM        : 'enum' ;
OUT         : 'out' ;
FORALL      : 'forall' ;
EXISTS      : 'exists' ;
AXIOM       : 'axiom' ;
QUOTE       : 'quote' ;
SPLICE      : 'splice' ;
DO          : 'do' ;
NOTATION    : 'notation' ;

TRUE        : 'true' ;
FALSE       : 'false' ;

// ============================================================================
// 3. Multi-Character Reserved Operators (Longest Match Before Single-Char)
// ============================================================================

WALRUS          : ':=' ;
MUT_ASSIGN      : '<-' ;
ARROW           : '->' ;
DOUBLE_COLON    : '::' ;
SUBTYPE         : '<:' ;
SUPERTYPE       : ':>' ;
DOUBLE_QUESTION : '??' ;
SUBSCRIPT_OPEN  : '_{' ;
SUPERSCRIPT_OPEN : '^{' ;  // O4: superscripts always require braces

// Multi-character comparison & logical operators (LEX-03).
// ASCII '||' is strictly OR_OR; mathematical norms use U+2016 (NORM_DELIM).
LE              : '<=' ;
GE              : '>=' ;
NEQ             : '!=' ;
EQEQ            : '==' ;
AND_AND         : '&&' ;
OR_OR           : '||' ;

// ============================================================================
// 4. Single-Character Structural Punctuation & Delimiters
// ============================================================================

SEMI        : ';' ;
COMMA       : ',' ;
COLON       : ':' ;
EQ          : '=' ;
AMP         : '&' ;
AT          : '@' ;
QUESTION    : '?' ;
BACKTICK    : '`' ;
CARET       : '^' ;
PIPE        : '|' ;

LBRACE      : '{' ;
RBRACE      : '}' ;
LPAREN      : '(' ;
RPAREN      : ')' ;
LBRACK      : '[' ;
RBRACK      : ']' ;
LANGLE      : '<' ;
RANGLE      : '>' ;

// Unicode paired mathematical circumfix delimiters (PAR-04)
LANGLE_BRACK : '\u27E8' ; // Unicode MATHEMATICAL LEFT ANGLE BRACKET (U+27E8)
RANGLE_BRACK : '\u27E9' ; // Unicode MATHEMATICAL RIGHT ANGLE BRACKET (U+27E9)
NORM_DELIM   : '\u2016' ; // Unicode DOUBLE VERTICAL LINE (U+2016)

// ============================================================================
// 5. Right-Glued Member Access (DOT_NAME) vs. Standalone Product Type (DOT)
// ============================================================================

DOT_NAME
    : '.' IDENT_CORE
    ;

DOT
    : '.'
    ;

// ============================================================================
// 6. Numeric, Character, and String Literals (Rev 5: single '_' separators)
// ============================================================================

FLOAT_LITERAL
    : DEC_DIGITS '.' DEC_DIGITS EXPONENT? FLOAT_SUFFIX?
    | DEC_DIGITS EXPONENT FLOAT_SUFFIX?
    | DEC_DIGITS FLOAT_SUFFIX
    ;

HEX_LITERAL
    : '0' [xX] HEX_DIGITS INT_SUFFIX?
    ;

OCT_LITERAL
    : '0' [oO] OCT_DIGITS INT_SUFFIX?
    ;

BIN_LITERAL
    : '0' [bB] BIN_DIGITS INT_SUFFIX?
    ;

INT_LITERAL
    : DEC_DIGITS INT_SUFFIX?
    ;

// [LEX-NUM-005] Longest match: wins only when longer than every valid literal.
MALFORMED_NUMBER
    : DEC_DIGITS '_' [\p{L}\p{Nd}_]*
    | DEC_DIGITS '.' DEC_DIGITS '_' [\p{L}\p{Nd}_]*
    | '0' [xXoObB] [\p{L}\p{Nd}_]*
    | DEC_DIGITS ('.' DEC_DIGITS)? [eE] ([+\-] | [\p{L}_] [\p{L}\p{Nd}_]*)?
    ;

CHAR_LITERAL
    : '\'' ( ESCAPE_SEQ | ~['\\\r\n] ) '\''
    ;

MULTILINE_STRING
    : '"""' .*? '"""'
    ;

STRING_LITERAL
    : '"' ( ESCAPE_SEQ | ~["\\\r\n] )* '"'
    ;

// [LEX-ERR-002] Error tokens. Valid literals are listed first and win ties.
BAD_STRING          : '"' ( '\\' ~[\r\n] | ~["\\\r\n] )* '"' ;
UNTERMINATED_STRING : '"' ( '\\' ~[\r\n] | ~["\\\r\n] )* ;
BAD_CHAR            : '\'' ( '\\' ~[\r\n] | ~['\\\r\n] )* '\'' ;
UNTERMINATED_CHAR   : '\'' ( '\\' ~[\r\n] | ~['\\\r\n] )* ;

// ============================================================================
// 7. Composite Macro Symbols and Identifiers (LEX-01, LEX-02)
// ============================================================================

MACRO_SYM
    : '\\' IDENT_CORE
    ;

UNDERSCORE
    : '_'
    ;

IDENT
    : IDENT_CORE
    ;

// ============================================================================
// 8. Generic Single-Character Operator Symbols
// ============================================================================

SYMBOL
    : [\-*/%!$#\p{Sm}\p{So}]
    ;

// ============================================================================
// 9. Lexer Fragments
// ============================================================================

fragment IDENT_CORE
    : ( LETTER | '_' IDENT_NO_UNDER ) ( IDENT_NO_UNDER | '_' IDENT_NO_UNDER )*
    ;

fragment LETTER
    : [\p{Lu}\p{Ll}\p{Lt}\p{Lm}\p{Lo}]
    ;

fragment IDENT_NO_UNDER
    : LETTER
    | [\p{Nd}]
    ;

// Revision 5: Strictly at most ONE '_' between consecutive digits (rejects 1__2)
fragment DEC_DIGITS
    : [0-9] ( '_'? [0-9] )*
    ;

fragment HEX_DIGITS
    : [0-9a-fA-F] ( '_'? [0-9a-fA-F] )*
    ;

fragment OCT_DIGITS
    : [0-7] ( '_'? [0-7] )*
    ;

fragment BIN_DIGITS
    : [01] ( '_'? [01] )*
    ;

fragment EXPONENT
    : [eE] [+\-]? DEC_DIGITS
    ;

fragment FLOAT_SUFFIX
    : [fF]
    | 'f32'
    | 'f64'
    ;

fragment INT_SUFFIX
    : [uU]? [lL]
    | 'i32'
    | 'i64'
    | 'u32'
    | 'u64'
    | 'n'
    ;

// Revision 5: Supports BMP \uXXXX and supplementary scalar \u{XXXXXX}.
// Lexer/post-lex validation MUST reject surrogates (U+D800..U+DFFF) and > U+10FFFF (E1003).
fragment ESCAPE_SEQ
    : '\\' [btnfr"'\\$]
    | '\\u' HEX_DIGIT HEX_DIGIT HEX_DIGIT HEX_DIGIT
    | '\\u{' HEX_DIGIT HEX_DIGIT? HEX_DIGIT? HEX_DIGIT? HEX_DIGIT? HEX_DIGIT? '}'
    ;

fragment HEX_DIGIT
    : [0-9a-fA-F]
    ;
```
