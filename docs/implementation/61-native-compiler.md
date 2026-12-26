# 61. Native Compiler (`src/compiler/`)

`IrLower.ts` + `DkIr.ts` + `IrVerifier.ts` lower Canonical AST with proof erasure (`[COMP-002]`) to `CEmitter.ts`, `HeaderEmitter.ts` (`.h`), `GpuEmitter.ts` (CUDA `.cu` / GLSL `.comp`), and `NativeCompiler.ts` (`gcc`/`clang` driver).
