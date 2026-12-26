# 124. Documentation Contributions

- Never hand-edit `docs/spec/` — regenerate via `scripts/tex2myst.py` from the authoritative `.tex` file.
- Track `:spec-status:` and `:impl-status:` independently via `.. dk-status::`.
- Verify every executable and proof snippet against `dkc` or `dedukt` before committing.
