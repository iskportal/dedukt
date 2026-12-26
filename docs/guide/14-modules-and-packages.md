# 14. Modules and Packages

```{dk-status} implemented
:profile: Core
:spec-status: Directory-Tree Modules Normative (Ch. 6); Package Manager Experimental
:impl-status: Implemented (TS ModuleLoader + PkgManager & Native dkc resolver/pkg)
:spec: Chapters 6, 7
```

- **Directory-tree lookup:** `package a.b.c;` maps directly to `<root>/a/b/c.dk` with no mandatory manifest.
- **Imports (`using`):** `using a.b.c;`, rejecting ambiguous imports ({dk-diag}`E3004`) and dependency cycles ({dk-diag}`E3005`).
- **Opt-in `dedukt pkg`:** Git-native packages via `dedukt.deps` and `dedukt.lock`, MVS resolution, canonical SHA-256 tree hashing ({dk-diag}`E8004`), `.dedukt/libs/` vendoring, and `allow_ffi` gates ({dk-diag}`E8007`).
