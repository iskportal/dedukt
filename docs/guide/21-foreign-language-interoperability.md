# 21. Foreign Language Interoperability

```{dk-status} experimental
:profile: Core
:spec-status: FFI Safety Boundary Normative (Ch. 34.3); C Library Export Experimental
:impl-status: C .so/.a/.h Export Implemented; High-Level C++/Fortran/Python Bindings Planned
:spec: Chapter 34
```

- **Supported today:** `@export` C-ABI shared libraries (`--lib` → `.so`), static archives (`--static` → `.a`), and auto-generated `extern "C"` `.h` headers (`Int`/`Float64`/`Bool`/`String`), callable from C, C++, Python (`ctypes`/`cffi`), and Fortran (`ISO_C_BINDING`).
- **Safety boundaries:** Foreign calls require `{ffi}` (forbidden in `@pure` / `DeduKt-CIC`, {dk-diag}`E7001`/`E6003`) and `allow_ffi` in `dedukt.deps` ({dk-diag}`E8007`).
- **Planned:** Dedicated Python extension bindings, Fortran array-descriptor wrappers, and cross-language translation tooling.
