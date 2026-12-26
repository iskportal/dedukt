# 60. Module Loader and Package Manager (`src/loader/`, `src/pkg/`)

`ModuleLoader.ts` builds acyclic directory-tree `ModuleGraph`s; `PkgManager.ts`, `ManifestParser.ts`, `MvsResolver.ts`, `GitCache.ts`, and `TreeHash.ts` implement Git-native MVS dependency resolution, canonical SHA-256 tree hashing, `.dedukt/libs/` vendoring, and `allow_ffi` enforcement.
