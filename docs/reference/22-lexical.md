# 22. Lexical Reference

```{dk-status} implemented
:profile: Core
:spec-status: Normative (Ch. 2, App. A)
:impl-status: Implemented (TS + Native dkc)
```

- **Source files:** `.dk`, UTF-8 ({dk-diag}`E1001`), literate ignored prose with {dk-diag}`W1001`.
- **Keywords:** See [Appendix A](../appendices/a-keywords).
- **Literals:** Decimal/hex/bin/oct ints (`i8`..`u64`), exact decimals (`0.1`, `1e-6`, {dk-rule}`TYPE-LIT-002`), `"..."` & multiline strings, `'c'`, `true`/`false`, `{}`.
- **Comments:** `//` and nested `/* ... */` ({dk-diag}`E1002`).
