# 42. Command-Line Interface

Both the **Native CLI** (`dedukt` / `build/dkc`) and the **TypeScript Reference CLI** (`npm run dedukt --`) expose a unified subcommand surface:

| Command | Native CLI (`dedukt` / `build/dkc`) | TypeScript CLI (`npm run dedukt --`) | Purpose |
| :--- | :--- | :--- | :--- |
| `check <file.dk>` | Supported | Supported | Scan, lex, elaborate, resolve, and type-check |
| `check --proof <file.dk>` | Supported | Supported | Independent `DeduKt-CIC` proof verification |
| `run <file.dk>` | Supported (compile + execute + cleanup) | Supported (interpreter + `--comptime`) | Execute a `.dk` program |
| `build <file.dk> <out>` | Supported (C11, `--lib`, `--static`, `--openmp`, `--simd`, `-O0/-O2/-O3`, `--gpu=cuda\|glsl`, `--header=<h>`) | Supported (C11, `--lib`, `--static`, `--openmp`, `--simd`, `--gpu`) | Ahead-of-time native binary, shared/static C library, or GPU kernel |
| `lsp [flags]` | Supported (delegates stdio to `dkc-lsp`) | Supported (`--proof`, `--comptime`, `--debounce=<ms>`, `--root <dir>`) | Start LSP 3.17 Language Server over stdio JSON-RPC 2.0 |
| `ast <file.dk>` | Supported (JSON AST dump) | Supported (Canonical AST JSON) | Inspect parsed AST |
| `pkg <cmd>` | `init`, `add`, `remove`, `list`, `verify` | `init`, `add`, `remove`, `install`, `verify`, `tree`, `vendor`, `audit` | Decentralized Git package manager (`dedukt.deps`) |
| `render <file.dk>` | Planned | Supported (`--eval`, `--standalone`, `--out`) | Render literate `.dk` → `.tex` |
| `--version` / `-v` | `dedukt 0.9.6` | Supported | Print toolchain version |

## Launching the Language Server

```bash
# Native zero-Node LSP (standalone binary or via `dedukt` wrapper)
dedukt lsp
dedukt lsp --proof
./build/dkc-lsp --proof --comptime

# TypeScript Reference CLI LSP (works from any workspace directory)
npm run dedukt -- lsp --proof --debounce=50 --root /path/to/workspace
```
