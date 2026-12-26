# 12. Syntax and Grammar

```{dk-status} implemented
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (ANTLR4 Pass-1 + Pass-2 Elaborator)
:spec: Chapter 4, Appendices A & B
```

- **Two-pass parsing:** Pass 1 (`DeduKtParser.g4`) is context-free and preserves surface operator/juxtaposition chains; Pass 2 elaborates active notations with full type information.
- **Braced calls:** Function calls use `f{a, b}` and named arguments `Point{x := 3, y := 4}`, reserving `(...)` for grouping and parameter lists.
- **Generic headers:** `<T, out U, n : Nat, u : Level, u <= v, effect E>`.
- **Normative grammars:** [Appendix A (Lexer)](../spec/appendix-a-antlr4-lexer-grammar-texttt-deduktlexer-) and [Appendix B (Parser)](../spec/appendix-b-antlr4-parser-grammar-texttt-deduktparse).
