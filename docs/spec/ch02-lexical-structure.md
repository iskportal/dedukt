# Chapter 2: Lexical Structure

```{dk-status} normative
:spec: v0.9 Draft rev 3.6
Part: Language Foundations
```

This chapter defines the exact translation of a sequence of Unicode scalar values into a stream of lexical tokens. The normative ANTLR4 lexer grammar appears in Appendix `§app:lexer`.

## Source Encoding and Line Conventions

(dk-rule-lex-enc-001)=
- `[LEX-ENC-001]` DeduKt source files MUST be encoded in UTF-8. An optional leading UTF-8 Byte Order Mark (`U+FEFF`) MUST be stripped prior to lexing.

(dk-rule-lex-enc-002)=
- `[LEX-ENC-002]` Invalid UTF-8 byte sequences MUST be rejected as a lexical error (`E1001`) before parsing begins.

(dk-rule-lex-enc-003)=
- `[LEX-ENC-003]` Implementations MUST support Unicode 15.0 or later for character class properties (\texttt{\ p\{Lu\}}, \texttt{\ p\{Sm\}}, etc.).

(dk-rule-lex-enc-004)=
- `[LEX-ENC-004]` All identifiers and macro symbols MUST be normalized to Unicode Normalization Form C (NFC) outside literals before tokenization. Two identifiers whose NFC forms are identical denote the same identifier.

(dk-rule-lex-enc-005)=
- `[LEX-ENC-005]` Line endings `CR LF` (`U+000D U+000A`) and lone `CR` (`U+000D`) MUST be normalized to `LF` (`U+000A`) for line counting and multiline string literals.

(dk-rule-lex-enc-006)=
- `[LEX-ENC-006]` Horizontal tabs (`U+0009`) are treated as whitespace equivalent to spaces for tokenization. Diagnostic column offsets MUST be reported in Unicode scalar values (1-indexed), while implementations MAY additionally record UTF-8 byte offsets for tooling.

## Character Classes

The lexer partitions Unicode scalar values into the following disjoint classes:
- **Letters** (`LETTER`): Unicode general categories `Lu`, `Ll`, `Lt`, `Lm`, `Lo`.
- **Decimal digits** (`Nd`): Unicode decimal number characters (ASCII `0`–`9` for numeric literals; general \texttt{\ p\{Nd\}} permitted inside identifiers).
- **Whitespace** (`WS`): space (`U+0020`), tab (`U+0009`), carriage return (`U+000D`), line feed (`U+000A`), form feed (`U+000C`).
- **Mathematical and other symbols** (`SYMBOL`): ASCII operator characters \texttt{+ - * / % ! \textasciitilde{} \$ #} together with Unicode categories `Sm` (Math_Symbol) and `So` (Other_Symbol), excluding reserved structural delimiters (`=`, `<`, `>`, `|`, `^`, $\langle$, $\rangle$, $\|$).
- **Reserved punctuation and delimiters**: \texttt{; , : . & @ ? ` \ _ ( ) \{ \} [ ] < > = | ^ " '} and paired Unicode delimiters $\langle$ (`U+27E8`), $\rangle$ (`U+27E9`), $\|$ (`U+2016`).

## Identifiers and Reserved Keywords

(dk-rule-lex-ident-001)=
- `[LEX-IDENT-001]` An identifier (`IDENT`) MUST match the fragment `IDENT_CORE`:
  

$$
\texttt{IDENT\_CORE} \Coloneqq (\texttt{LETTER} \mid \texttt{'\_'}\;\texttt{IDENT\_NO\_UNDER})\;(\texttt{IDENT\_NO\_UNDER} \mid \texttt{'\_'}\;\texttt{IDENT\_NO\_UNDER})^*
$$

  where `IDENT_NO_UNDER` is $`LETTER` \mid \texttt{\ p\{Nd\}}$.

(dk-rule-lex-ident-002)=
- `[LEX-IDENT-002]` Identifiers are case-sensitive. A leading underscore followed by a letter or digit (e.g., `_tmp`) is a valid `IDENT`; a lone underscore `_` is the distinct wildcard token `UNDERSCORE`.
- `[LEX-IDENT-002a]` Quoted or escaped identifiers (e.g.\ backtick-escaped keywords) are not part of DeduKt (resolving O2).

(dk-rule-lex-ident-003)=
- `[LEX-IDENT-003]` An identifier MUST NOT end with a trailing underscore `'_'`. Consequently, the sequence \texttt{T_\{i\}} NEVER lexes as an identifier `T_` followed by \texttt{\{}; it strictly lexes as `IDENT("T")`, \texttt{SUBSCRIPT_OPEN("_\{")}, `IDENT("i")`, `RBRACE("\`")}.

(dk-rule-lex-ident-004)=
- `[LEX-IDENT-004]` A composite macro symbol (`MACRO_SYM`) consists of a backslash `'\'` immediately followed by `IDENT_CORE` (e.g., `\ nabla`, `\ partial`). Because `IDENT_CORE` forbids trailing underscores, \texttt{\ nabla_\{i\}} strictly lexes as `MACRO_SYM("\ nabla")`, \texttt{SUBSCRIPT_OPEN("_\{")}, `IDENT("i")`, `RBRACE("\`")}.

(dk-rule-lex-ident-005)=
- `[LEX-IDENT-005]` Identifiers are separated by whitespace or punctuation; an identifier never contains whitespace. A name containing spaces requires a quoted identifier form. That form is not yet defined (Chapter `§ch:open`), so this version has no names containing spaces.

### Reserved Hard Keywords

The following 31 words are reserved hard keywords and MUST NOT be used as ordinary identifiers:

`package`, `using`, `local`, `lazy`, `mut`, `return`,
`if`, `else`, `when`, `while`, `for`, `in`, `is`, `break`, `continue`,
`try`, `catch`, `finally`, `throw`,
`sealed`, `enum`, `out`, `forall`, `exists`, `axiom`, `quote`, `splice`, `do`, `notation`,
`true`, `false`.

Soft contextual keywords (such as `Notation`, `Precedence`, `Fixity`) are ordinary identifiers resolved through standard library contexts rather than hard lexer tokens.

## Numeric, Character, and String Literals

(dk-rule-lex-num-001)=
- `[LEX-NUM-001]` Integer literals support decimal (`42`, `1_000_000`), hexadecimal (`0xFF`), octal (`0o755`), and binary (`0b1010_0101`) bases. Underscore separators MAY appear between digits but MUST NOT appear at the start, at the end, or adjacent to a base prefix or type suffix.

(dk-rule-lex-num-002)=
- `[LEX-NUM-002]` Integer type suffixes are `i32`, `i64` (or `L`/`l`), `u32`, `u64` (or `uL`/`UL`), and `n` (arbitrary-precision `Nat`). Unsuffixed integer literals have arbitrary-precision lexical values; their static type is determined during elaboration (defaulting to `Int64` in `Core` numeric contexts or `Int`/`Real` when expected).

(dk-rule-lex-num-003)=
- `[LEX-NUM-003]` Floating-point literals require either a decimal point with digits on both sides (`3.14`), an exponent (`1e-6`), or a float suffix (`f`, `F`, `f32`, `f64`). A trailing dot without digits (e.g., `1.toReal`) MUST NOT lex as a float; it lexes as `INT_LITERAL("1")` followed by `DOT_NAME(".toReal")`.

(dk-rule-lex-num-005)=
- `[LEX-NUM-005]` **Incomplete exponents.** A decimal digit sequence, optionally with a fraction, followed by `e` or `E` that does not start a complete exponent is one `MALFORMED_NUMBER` token (`E1004`): `1e`, `1e+`, `2em`, `1.5e`. `1 e` is two factors. `2x` is the two tokens `2` and `x` (`[ELAB-JUX-001]`). Digits followed by a suffix of `[LEX-NUM-002]` or `[LEX-NUM-003]` remain one literal.

(dk-rule-lex-num-004)=
- `[LEX-NUM-004]` If a fixed-width literal exceeds the representable range of its explicit or target fixed-width integer type, compilation MUST fail with a literal-overflow error (`E1004`).

(dk-rule-lex-str-001)=
- `[LEX-STR-001]` Character literals (`'a'`, `'\ n'`, `'\ u03B1'`) denote a single Unicode scalar value (`Char`). Single-line strings (`"..."`) forbid unescaped newlines; multiline strings (`"""..."""`) preserve raw newlines without escape processing.

## Operators and Symbols

(dk-rule-lex-op-001)=
- `[LEX-OP-001]` Tokenization follows maximal munch (longest match first), with ties broken by declaration order in `DeduKtLexer.g4`.

(dk-rule-lex-op-002)=
- `[LEX-OP-002]` The multi-character relational and logical operators `<=` (`LE`), `>=` (`GE`), `!=` (`NEQ`), `==` (`EQEQ`), `&&` (`AND_AND`), and `||` (`OR_OR`) are dedicated lexer tokens matched before single-character `<`, `>`, `=`, `!`, `&`, and `|`.

(dk-rule-lex-op-003)=
- `[LEX-OP-003]` The structural multi-character tokens `:=` (`WALRUS`), `<-` (`MUT_ASSIGN`), `->` (`ARROW`), `::` (`DOUBLE_COLON`), `<:` (`SUBTYPE`), `:>` (`SUPERTYPE`), `??` (`DOUBLE_QUESTION`), and \texttt{_\{} (`SUBSCRIPT_OPEN`) are reserved structural tokens and MUST NOT be overridden as user operators.

(dk-rule-lex-op-004)=
- `[LEX-OP-004]` User-definable single-character ASCII and Unicode mathematical symbols lex individually as `SYMBOL`. Multi-symbol sequences (such as `! -` or `**`) are preserved as adjacent `operatorToken` elements in Pass 1 and resolved by Pass 2 elaboration.

(dk-rule-lex-op-005)=
- `[LEX-OP-005]` Comment delimiters `//` and `/*` take precedence over `SYMBOL('/')` via maximal munch.

(dk-rule-lex-op-006)=
- `[LEX-OP-006]` **Operator whitespace invariance:** Because `WS` is routed to `HIDDEN` and unregistered operator characters lex individually as `SYMBOL`, `a ! - b` and `a!-b` MUST produce identical token streams (`IDENT("a")`, `SYMBOL("!")`, `SYMBOL("-")`, `IDENT("b")`). Whitespace is significant only when it breaks a multi-character reserved token from Section 3 of `DeduKtLexer.g4`: `a!=b` lexes with `NEQ("!=")`; `a ! = b` lexes with `SYMBOL("!")` followed by `EQ("=")`.

(dk-rule-lex-op-007)=
- `[LEX-OP-007]` **ASCII `||` vs.\ Unicode norm `U+2016`:** ASCII `||` is strictly reserved for `OR_OR`. Mathematical norm circumfix delimiters MUST use Unicode double vertical line (`U+2016`, token `NORM_DELIM`); ASCII `||v||` is never a norm.

## Delimiters and Punctuation

DeduKt assigns an unambiguous role to every structural delimiter:
- `;` (`SEMI`): mandatory statement terminator.
- `:=` (`WALRUS`): sole value/type/function definition operator and named-argument separator.
- `<-` (`MUT_ASSIGN`): sole mutable rebinding operator for `mut` bindings.
- `=` (`EQ`): privileged propositional equality relation (never assignment).
- `:` (`COLON`): type annotation; `::` (`DOUBLE_COLON`): property constraint; `<:` / `:>`: subtype/supertype bounds.
- `&` (`AMP`): conjunction of multiple constraints on a single header parameter.
- `DOT_NAME` (`.ident`, no whitespace after dot) versus standalone `DOT` (`.`): right-glued `.ident` denotes member/extension access (whitespace or newlines *before* the dot are ignored, enabling fluent chaining); standalone `.` denotes the product-type constructor `A . B`.

(dk-rule-patl-tick-001)=
- ``` (`BACKTICK`): AST boundary inside an operator chain (`[PATL-TICK-001]`). \item `()` grouping and parameter lists; \texttt{\{\}} contexts, expression blocks, call arguments, and comma-marked lists; `[]` indexing; `<>` generic parameters and type arguments; `|...|`, $\|{\dots}\|$, $\langle{\dots}\rangle$ circumfix notations.

## Lexical Ambiguity and Normative Tokenization Table

To guarantee identical lexing across all implementations, Table `§tab:tokenization` establishes normative test cases that every conforming lexer MUST reproduce exactly.

| \begin{table}[htbp]  –`LEX-03`.}    **Input Source** | **Mandatory Token Stream** |
| --- | --- |
| \texttt{T_\{i\}} | `IDENT("T")`, \texttt{SUBSCRIPT_OPEN("_\{")}, `IDENT("i")`, `RBRACE("\`")} |
| \texttt{\ nabla_\{i\}} | `MACRO_SYM("\ nabla")`, \texttt{SUBSCRIPT_OPEN("_\{")}, `IDENT("i")`, `RBRACE("\`")} |
| `foo_bar` | `IDENT("foo_bar")` |
| `_tmp` | `IDENT("_tmp")` |
| `_` | `UNDERSCORE("_")` |
| `a <= b` | `IDENT("a")`, `LE("<=")`, `IDENT("b")` |
| `a >= b != c` | `IDENT("a")`, `GE(">=")`, `IDENT("b")`, `NEQ("!=")`, `IDENT("c")` |
| `x.foo` | `IDENT("x")`, `DOT_NAME(".foo")` |
| `A . B` | `IDENT("A")`, `DOT(".")`, `IDENT("B")` |
| `1.toReal` | `INT_LITERAL("1")`, `DOT_NAME(".toReal")` |
| `1.5` | `FLOAT_LITERAL("1.5")` |
| `1e-6` | `FLOAT_LITERAL("1e-6")` |
| `1e` | `MALFORMED_NUMBER("1e")`, `E1004` |
| `$\partial$_x y` | `SYMBOL`, `IDENT("_x")`, `IDENT("y")` (`[LEX-IDENT-002]`) |
| `f<T>` | `IDENT("f")`, `LANGLE("<")`, `IDENT("T")`, `RANGLE(">")` |
| `op??` | `IDENT("op")`, `DOUBLE_QUESTION("??")` |
| \end{table} |  |

## Comments and Documentation Comments

(dk-rule-lex-com-001)=
- `[LEX-COM-001]` Single-line comments begin with `//` and extend to the next `LF` or end of file.

(dk-rule-lex-com-002)=
- `[LEX-COM-002]` Block comments begin with `/*` and end with `*/`. Block comments MUST support arbitrary nesting so commented-out regions may contain other block comments.

(dk-rule-lex-com-003)=
- `[LEX-COM-003]` Documentation comments begin with `/**` and end with `*/`, also supporting nesting. A documentation comment immediately preceding a declaration (separated only by whitespace or annotations) attaches to that declaration in the canonical AST.

(dk-rule-lex-com-004)=
- `[LEX-COM-004]` Unterminated block or documentation comments MUST be reported as a lexical error (`E1002`).

## Lexical Errors

A conforming lexer MUST classify lexical failures into distinct error codes: `E1001` (invalid UTF-8), `E1002` (unterminated comment or string/character literal), `E1003` (invalid escape sequence or unrecognized character), and `E1004` (malformed or overflowing numeric literal). The classification is exact:

(dk-rule-lex-err-002)=
- `[LEX-ERR-002]` An unterminated string or character literal, or a comment whose `/*` and `*/` do not balance, is `E1002`. A terminated string or character literal that is not a valid literal, a surrogate or out-of-range \texttt{\ u\{\}} escape, and any unrecognized character are `E1003`. One faulty literal produces one diagnostic.

(dk-rule-lex-err-003)=
- `[LEX-ERR-003]` A digit sequence with a misplaced or trailing `_`, a fraction followed by `_`, a radix prefix not followed by a valid digit sequence, and an incomplete exponent (`[LEX-NUM-005]`) form one `MALFORMED_NUMBER` token and are `E1004`. Longest match applies, so `0x1G` is one error, not two tokens.

After recording a lexical error, a compiler SHOULD synchronize at the next whitespace or `;` to report subsequent errors without crashing.
