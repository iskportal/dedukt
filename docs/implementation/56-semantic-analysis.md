# 56. Semantic Analysis (`src/semantics/`)

Implements `SymbolTable`, `CoreResolver`, `CoreTypeChecker`, `generics.ts` (principal LUB instantiation & variance), `universes.ts` (difference-constraint solver), `witnesses.ts` (4-tier scope-over-specificity search), and `effects.ts` (`{side, div, exn, ffi}` lattice + `Sendable`/`Sync` checks).
