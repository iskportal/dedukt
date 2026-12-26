# 58. Runtime Implementation (`src/runtime/`, `runtime/c/dedukt_rt.h`)

TypeScript CEK abstract machine (`CoreAbstractMachine.ts`, `Env.ts`, `Frame.ts`, `MutCell.ts`, `ExprVal.ts`, `SysIoBuiltins.ts`, `M23HpcBuiltins.ts`) paired with the single-header C11 runtime `runtime/c/dedukt_rt.h` (persistent bump-allocated lists, SplitMix64 RNG, NIST SHA-256, SIMD/OpenMP/pthreads/atomics/channels).
