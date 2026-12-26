# 40. Standard Library Development

- Reserved `dedukt.*` namespace (`[STD-002]`).
- Bit-identical differential testing between the TypeScript interpreter and native C11 runtime.
- Strict `{side}`/`{ffi}` effect tagging so impure intrinsics cannot leak into `@pure` or `DeduKt-CIC`.
