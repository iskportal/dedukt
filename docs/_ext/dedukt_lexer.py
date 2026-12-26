"""
Pygments lexer for the DeduKt programming language (v0.9.6 / Spec v0.9 rev 3.6).

Derived directly from spec/DeduKtLexer.g4 and editors/vscode/syntaxes/dedukt.tmLanguage.json.
Supports all 31 reserved hard keywords, @annotations, \\macro symbols, braced scripts,
circumfix delimiters, sequential backtick chains, exact decimal literals, multiline
strings, and nested /* ... */ block comments.
"""

from pygments.lexer import RegexLexer, bygroups, words
from pygments.token import (
    Comment,
    Keyword,
    Name,
    Number,
    Operator,
    Punctuation,
    String,
    Text,
)

HARD_KEYWORDS = (
    "package",
    "using",
    "as",
    "local",
    "mut",
    "lazy",
    "sealed",
    "enum",
    "abstract",
    "extends",
    "if",
    "else",
    "when",
    "other",
    "for",
    "in",
    "while",
    "return",
    "break",
    "continue",
    "try",
    "catch",
    "finally",
    "throw",
    "true",
    "false",
    "this",
    "axiom",
    "quote",
    "splice",
    "notation",
    "effect",
    "forall",
    "exists",
    "theorem",
    "refl",
    "in",
    "out",
)

BUILTIN_TYPES = (
    "Any",
    "Nothing",
    "Unit",
    "Bool",
    "Char",
    "String",
    "Nat",
    "Int",
    "Int8",
    "Int16",
    "Int32",
    "Int64",
    "UInt8",
    "UInt16",
    "UInt32",
    "UInt64",
    "Rational",
    "Real",
    "Float32",
    "Float64",
    "List",
    "Tuple",
    "Option",
    "Result",
    "Iterator",
    "Tensor",
    "Throwable",
    "Expr",
    "Prop",
    "Type",
    "Level",
    "Eq",
    "False",
    "Acc",
    "Task",
    "TaskScope",
    "Atomic",
    "Mutex",
    "Channel",
    "Sendable",
    "Sync",
    "Notation",
    "Fixity",
    "Precedence",
    "NotationInfo",
    "NotationDetail",
    "NonZero",
    "SeparationWitness",
    "PositivityWitness",
)


class DeduKtLexer(RegexLexer):
    name = "DeduKt"
    aliases = ["dedukt", "dk"]
    filenames = ["*.dk"]
    mimetypes = ["text/x-dedukt"]

    tokens = {
        "root": [
            (r"\s+", Text.Whitespace),
            # Line comments
            (r"//[^\n]*", Comment.Single),
            # Nested block comments
            (r"/\*", Comment.Multiline, "block_comment"),
            # Multiline strings
            (r'"""', String.Double, "multiline_string"),
            # Standard strings & chars
            (r'"(?:\\.|[^"\\])*"', String.Double),
            (r"'(?:\\.|[^'\\])'", String.Char),
            # Annotations (@pure, @total, @decreasing, @kernel, @export, @extern, @eff)
            (r"@[A-Za-z_][A-Za-z0-9_]*", Name.Decorator),
            # Macro symbols (\alpha, \partial, \sum, etc.)
            (r"\\[A-Za-z_][A-Za-z0-9_]*", Name.Builtin),
            # Operator inspection (op??, op?)
            (r"(\?\?|\?)", Operator),
            # Keywords
            (words(HARD_KEYWORDS, prefix=r"\b", suffix=r"\b"), Keyword.Reserved),
            # Built-in core & proof types
            (words(BUILTIN_TYPES, prefix=r"\b", suffix=r"\b"), Keyword.Type),
            # Numeric literals (hex, bin, oct, float/exact decimal with optional suffix)
            (r"\b0[xX][0-9a-fA-F_]+(?:[iu](?:8|16|32|64))?\b", Number.Hex),
            (r"\b0[bB][01_]+(?:[iu](?:8|16|32|64))?\b", Number.Bin),
            (r"\b0[oO][0-7_]+(?:[iu](?:8|16|32|64))?\b", Number.Oct),
            (r"\b[0-9][0-9_]*(?:\.[0-9][0-9_]*)?(?:[eE][+-]?[0-9_]+)?(?:f32|f64|i8|i16|i32|i64|u8|u16|u32|u64)?\b", Number.Float),
            # Multi-character operators & binding symbols
            (r":=|<-|->|==|!=|<=|>=|&&|\|\||<:|\.\.", Operator),
            # Backtick sequential composition & scripts
            (r"`|\^\{|_\{", Operator),
            # Unicode mathematical & circumfix operators
            (r"[∀∃λΠΣ→↔≤≥≠≡∘⊗⊕∂∇‖⟨⟩∈∉⊆⊂∪∩×·]", Operator),
            # Single-character operators
            (r"[+\-*/%=<>!&|~^]", Operator),
            # Delimiters & punctuation
            (r"[{}()\[\],;:.]", Punctuation),
            # Type / Context PascalCase identifiers
            (r"\b[A-Z][A-Za-z0-9_]*\b", Name.Class),
            # Function call / identifier
            (r"([a-z_][A-Za-z0-9_]*)(\s*)(\{)", bygroups(Name.Function, Text.Whitespace, Punctuation)),
            (r"\b[a-z_][A-Za-z0-9_]*\b", Name.Variable),
            (r".", Text),
        ],
        "block_comment": [
            (r"/\*", Comment.Multiline, "#push"),
            (r"\*/", Comment.Multiline, "#pop"),
            (r"[^/*]+", Comment.Multiline),
            (r"[/*]", Comment.Multiline),
        ],
        "multiline_string": [
            (r'"""', String.Double, "#pop"),
            (r'[^"]+', String.Double),
            (r'"', String.Double),
        ],
    }


def setup(app):
    app.add_lexer("dedukt", DeduKtLexer)
    app.add_lexer("dk", DeduKtLexer)
    return {
        "version": "0.9.6",
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
