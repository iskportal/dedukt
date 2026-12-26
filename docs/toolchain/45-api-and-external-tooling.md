# 45. Public Engine API & External Tooling

`src/api/` exports `DeduktEngine`, `DeduktSession`, `checkSource`, `checkProject`, `inspectAt`, `LatexFormatter`, and `TexRenderer` for embedding DeduKt in IDEs, web services, and document pipelines. Native Python bindings (`ctypes`/`cffi` over `--lib` `.so` exports) work today; high-level Python wrapper packages are planned.
