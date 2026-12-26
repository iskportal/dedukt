# 64. Self-Hosting (`selfhost/`, `Makefile`, `scripts/bootstrap-native.sh`)

DeduKt is **fully self-hosted** with zero Node.js or TypeScript dependency at build time or runtime. Only a C11 compiler (`gcc` or `cc`), `ar`, and `sha256sum` are required.

## Self-Hosted Modules (`selfhost/dedukt/`)

| Module | Responsibility |
| :--- | :--- |
| `scanner.dk` | Literate `.dk` ignored-text vs. column-1 code-context scanner |
| `lexer.dk` | Tokenizer (31 keywords, scientific floats, hex literals, nested block comments, UTF-8 math ops) |
| `resolver.dk` | Multi-file package loader and module graph resolution |
| `elaborator.dk` | Pass-2 notation elaboration, generic struct monomorphization, operator overloading, `@comptime` folding |
| `typecheck.dk` | Bidirectional type checker, fixed-width machine types, `&mut` exclusivity, arena/concurrency builtins |
| `proof_kernel.dk` | Independent `DeduKt-CIC` proof verifier (`--proof`) |
| `codegen.dk` | C11 code emitter (`for` ranges, bitwise ops, compound assign, structs, arenas, OpenMP, Pthreads, `dkc ast` JSON) |
| `hpc_emit.dk` | OpenMP, SIMD, and CUDA/GLSL GPU kernel emitter |
| `pkg.dk` | Decentralized package manager (`dedukt.deps`) |
| `dkc.dk` | Native CLI driver (`check`, `run`, `build`, `ast`, `pkg`, `lsp`) |
| `lsp.dk` & `lsp_main.dk` | Standalone native LSP 3.17 server (`build/dkc-lsp`) |

## 3-Stage Fixed-Point Bootstrap

```bash
make bootstrap # Stage 0 (dkc_seed.c -> dkc0) -> Stage 1 (dkc1) -> Stage 2 (dkc) + build/dkc-lsp
make test-native # Runs selfhost/tests/run_selfhost_tests.dk natively (zero Node.js)
make dist # Produces relocatable dist/dedukt-native/ bundle (bin/dedukt, bin/dkc, bin/dkc-lsp, include/dedukt_rt.h)
make update-seed # Refreshes selfhost/bootstrap/dkc_seed.c after verifying Stage 1 === Stage 2 SHA-256
```

`scripts/bootstrap-native.sh` asserts that `sha256sum build/dkc1.c` and `sha256sum build/dkc.c` are **bit-for-byte identical**, then compiles `build/dkc-lsp` and bundles both executables into `dist/dedukt-native/bin/` with `DEDUKT_RUNTIME_INC` and `DEDUKT_LSP_BIN` pre-wired in the `bin/dedukt` wrapper.

## Repository Split

- **`dedukt` (Native Distribution):** Contains `selfhost/`, `runtime/c/`, `stdlib/`, `editors/`, `lean/`, `spec/`, `docs/`, `Makefile`, and `scripts/bootstrap-native.sh` — zero Node.js or TypeScript required.
- **`dedukt-ts` (TypeScript Reference Implementation):** Contains the 14-module TypeScript compiler, interpreter, engine API, reference LSP (`src/`), and full conformance test suite (`tests/`).
