# 41. Compiler

```{dk-status} implemented
:profile: Core & Proof
:spec-status: Pipeline Normative (Ch. 34); Native C11/GPU Backend & Self-Hosted Compiler Complete (v0.9.6)
:impl-status: Implemented (Self-Hosted 12-module Native `dkc` + `dkc-lsp` & Reference TypeScript `dedukt-ts`)
```

DeduKt ships with two unified, spec-aligned toolchains:

1. **Native Self-Hosted Toolchain (`dedukt` / `dkc` + `dkc-lsp`):** Zero Node.js required at build time or runtime. Bootstraps from `selfhost/bootstrap/dkc_seed.c` via a bit-for-byte verified 3-stage fixed point (`make bootstrap`).
2. **TypeScript Reference Toolchain (`dedukt-ts`):** Modular 14-module compiler, interpreter, `DeduKt-CIC` kernel, shared engine API, and reference LSP (`src/`).

## Compilation Pipeline

Both toolchains follow the same staged architecture:

1. **Literate `.dk` Scan (`scanner.dk` / `src/frontend/Scan.ts`):** Separates ignored-text prose from column-1 `{ ... }` and `Name := { ... }` code contexts while emitting `W1001` on code-like ignored lines.
2. **Pass-1 Lex & Parse (`lexer.dk` / `DeduKtLexer.g4`, `DeduKtParser.g4`):** Handles all 31 hard keywords, scientific floats (`1e-6`, `6.022e23`), hex/oct/bin literals, nested `/* ... */` comments, multiline `"""` strings, `@annotations`, `\macro` symbols, braced scripts `_{...}`/`^{...}`, and circumfix delimiters (`|...|`, `‖...‖`, `⟨...⟩`).
3. **Pass-2 Elaboration (`elaborator.dk` / `src/notation/`):** Type-directed operator/notation elaboration, backtick sequential pipelines, generic instantiation, and `@comptime` constant folding.
4. **Name Resolution & Bidirectional Type Checking (`resolver.dk`, `typecheck.dk` / `src/semantics/`):** Enforces immutability, `&mut` reference exclusivity, fixed-width machine types, generic struct specialization, type-directed operator overloading, effect lattices, and witness tiers.
5. **Independent Proof Kernel (`proof_kernel.dk` / `src/kernel/`):** Enabled with `--proof`; verifies pure, total `DeduKt-CIC` propositions, inductives, and termination certificates before proof erasure.
6. **Code Generation (`codegen.dk`, `hpc_emit.dk` / `src/compiler/`):** Emits portable C11 (`runtime/c/dedukt_rt.h`), C headers (`--header=<path>`), OpenMP/SIMD vectorized loops (`--openmp`, `--simd`), POSIX pthread concurrency (`Mutex`, `Task`), and GPU compute kernels (`--gpu=cuda`, `--gpu=glsl`).

## Native Porting Capabilities (Phases 1–3)

The native self-hosted compiler (`dkc`) supports full computational and systems programming parity:

- **Phase 1 — Computational Core:** Scientific floats, hex literals, nested block comments, bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`), `for (i in a..b)` loops with `break`/`continue`, compound assignments (`+=`, `-=`, `*=`, `/=`), value-producing `if`-expressions, contiguous mutable buffers (`listZerosInt`, `listZerosF64`, `a[i] <- v`, `listFree*`), mutable struct fields (`p.x <- v`), IEEE-754 bitcasts, and hardware math intrinsics (`mathSqrt`, `mathFma`, `mathSin`, `mathCos`, `mathExp`, `mathLog`, `mathPow`, `mathAtan2`).
- **Phase 2 — Systems & Memory Control:** Fixed-width machine types (`U8`, `I32`, `U32`, `U64`, `F32`, `F64`), generic structs, `&mut` references, type-directed core operator overloading, and scoped arena memory reclamation (`arenaNew`, `arenaAllocI64`, `arenaAllocF64`, `arenaAllocF32`, `arenaUsed`, `arenaReset`, `arenaFree`).
- **Phase 3 — Concurrency, HPC & Introspection:** `@parallel` and `@simd` OpenMP C `for` loop lowering, POSIX pthread `Mutex` (`mutexNew`, `mutexLock`, `mutexUnlockSet`, `mutexFree`) and `Task` (`taskSpawn`, `taskAwait`), `@comptime` constant folding, and `dkc ast <file.dk>` JSON AST dumping.
