# DeduKt v0.9.6 — Native Self-Hosted Compiler, LSP 3.17 & Documentation

Zero Node.js or TypeScript required at build time or runtime. Requires only a C11 compiler (`gcc` or `cc`), `ar`, and `make`.

## Quickstart
```bash
make bootstrap # 3-stage bit-identical fixed-point `build/dkc` + native `build/dkc-lsp`
make test-native # Run self-hosted native test suite (zero Node.js)
make dist # Build relocatable dist/dedukt-native/ bundle

./build/dkc check file.dk
./build/dkc check --proof theorem.dk
./build/dkc run file.dk
./build/dkc build kernel.dk ./kernel --openmp --simd -O3
./build/dkc ast file.dk
./build/dkc lsp --proof
```

## Layout
- `selfhost/` — 12 self-hosted `.dk` modules (compiler + `lsp.dk`/`lsp_main.dk`), C11 bootstrap seed (`bootstrap/dkc_seed.c`), and native test runner.
- `runtime/c/dedukt_rt.h` — Portable C11 runtime (arenas, SIMD, Pthreads, stdio LSP framing, hardware math intrinsics).
- `stdlib/dedukt/` — Standard library (`io.dk`, `sys.dk`, `hpc.dk`, `gpu.dk`).
- `editors/` — VS Code LSP client (`editors/vscode/src/extension.ts`), Neovim (`editors/nvim/lua/dedukt/lsp.lua`), and JupyterLab tokenizer.
- `docs/` — Complete Sphinx + MyST + NuKleus documentation (tutorials, reference, LSP 3.17, self-hosting internals, and normative spec).
- `spec/` — Normative specification v0.9 Draft rev 3.6 (PDF/TeX) and ANTLR4 grammars.
- `lean/` — Lean 4.24.0 metatheory and kernel consistency proofs.
