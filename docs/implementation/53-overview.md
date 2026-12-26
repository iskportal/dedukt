# 53. Implementation Overview

The repository contains two complete implementations tested differentially against each other:
1. **TypeScript Reference Implementation (`src/`, 14 modules):** `diagnostics`, `ast`, `frontend`, `notation`, `semantics`, `kernel`, `concurrency`, `runtime`, `compiler`, `loader`, `pkg`, `api`, `lsp`, `cli`.
2. **Self-Hosted Native Compiler (`selfhost/dedukt/`, 10 `.dk` modules + `selfhost/bootstrap/dkc_seed.c` + `runtime/c/dedukt_rt.h`):** Zero-Node.js bootstrap via `make bootstrap` achieving bit-identical multi-stage SHA-256 fixed-point self-compilation.
