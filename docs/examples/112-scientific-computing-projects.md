# 112. Scientific Computing Projects

```{dk-status} experimental
:profile: Core
:spec-status: Parallel Determinism Normative ([NUM-PAR-001]); HPC/GPU Modules Experimental
:impl-status: Implemented (dedukt.hpc, dedukt.gpu, --openmp, --simd, --gpu=cuda|glsl)
```

Combine `dedukt.sys` (deterministic SplitMix64 streams), `dedukt.hpc` (portable SIMD + fixed-tree parallel reduction), and `dedukt.gpu` (`@kernel` CUDA/GLSL emission) for bit-reproducible numerical experiments compiled with `dkc build --openmp --simd`.
