# 10. Lexical Structure

```{dk-status} implemented
:profile: Core
:spec-status: Normative (v0.9 rev 3.6)
:impl-status: Implemented (TS + Native dkc)
:spec: Chapter 2, Appendix A
```

- **Encoding:** UTF-8 ({dk-diag}`E1001` on invalid UTF-8).
- **Identifiers & Keywords:** 31 reserved hard keywords (see [Appendix A](../appendices/a-keywords)). Quoted/escaped identifiers are disallowed.
- **Literals:** Decimal, hex (`0x`), binary (`0b`), octal (`0o`) integers with optional width suffixes (`i8`..`u64`); exact decimal literals (`0.1`, `1e-6`) preserved lexically for `Real`/`Rational` ({dk-rule}`TYPE-LIT-002`); single-line `"..."` and triple-quoted multiline strings; `'c'` char literals; `true`/`false`; unit `{}`.
- **Operators & Symbols:** Built-in Core operators, `\macro` symbols (`\alpha`, `\partial`), circumfix delimiters (`|...|`, `‖...‖`, `⟨...⟩`), and braced scripts `_{...}`/`^{...}`. Token `=` is permanently reserved across all profiles ({dk-rule}`CORE-EQ-001`).
- **Comments:** `//` line comments and nestable `/* ... */` block comments ({dk-diag}`E1002` on unterminated comments).
