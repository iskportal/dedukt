# 38. HPC Library (`dedukt.hpc`)

```{dk-status} experimental
:profile: Core
:spec-status: Fixed-Tree Reduction Normative ([NUM-PAR-001]); Module API Experimental
:impl-status: Implemented (TS + Native C11/OpenMP/SIMD: stdlib/dedukt/hpc.dk)
```

`sumRangeF64`, `vecAddF64`, `vecMulF64`, `vecSaxpyF64`, `vecDotF64`, `vecSumF64`, `simdWidth`, lock-free `atomicNew/Load/Store/Add/Cas`, and bounded MPMC `chanNew/Send/Recv/Len/Close`.
