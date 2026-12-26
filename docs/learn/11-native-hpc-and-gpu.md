# 11. Native Compilation, SIMD, OpenMP, and GPU Kernels

```{dk-status} experimental
:profile: Core
Ahead-of-time C11 compilation (`build`), OpenMP/SIMD flags, `dedukt.hpc`, and CUDA/GLSL `@kernel` emission (`dedukt.gpu`) are implemented and verified in DeduKt v0.9.6, and are scheduled for formal standardization in a future specification revision.
```

## Ahead-of-Time Native Binaries

Both `build/dkc build` and `npm run dedukt -- build` lower DeduKt programs through `DK-IR` to C11 linked against `runtime/c/dedukt_rt.h`, erasing all proof declarations and producing a standalone native executable:

```bash
$ build/dkc build contexts.dk ./contexts_bin
$ ./contexts_bin
25
```

You can pass optimization flags (`-O0` through `-O3`) as well as `--openmp` and `--simd` (`-march=native -O3`) directly to `build`.

## Deterministic Parallel Reduction (`[NUM-PAR-001]`)

Standard parallel floating-point summation produces different rounding results depending on thread scheduling. DeduKt enforces **fixed-tree deterministic parallel reduction** ({dk-rule}`NUM-PAR-001`) so parallel runs match sequential runs bit-for-bit:

```dedukt
{
  s : Float64 := hpcSumRangeF64{100};
  println{s};
}
```

Output: `5050` (bit-identical between the interpreter, single-threaded native binary, and `--openmp` parallel binary).

## Portable SIMD, Lock-Free Atomics, and Channels (`dedukt.hpc`)

Import `dedukt.hpc` for high-throughput numerical and concurrent workloads:

- **Portable `Float64` SIMD:** `vecAddF64`, `vecMulF64`, `vecSaxpyF64`, `vecDotF64`, `vecSumF64`, `simdWidth`.
- **Acquire-release `AtomicI64` (`<stdatomic.h>`):** `atomicNew`, `atomicLoad`, `atomicStore`, `atomicAdd`, `atomicCas`.
- **Bounded MPMC `ChannelI64` (`pthread_mutex`/`cond`):** `chanNew`, `chanSend`, `chanRecv`, `chanLen`, `chanClose`.

## GPU Compute Kernels (`dedukt.gpu`)

Data-parallel functions annotated with `@kernel` can be compiled to CUDA (`.cu`) or GLSL compute shaders (`.comp`):

```bash
$ build/dkc build sim.dk ./sim --gpu=cuda
$ build/dkc build sim.dk ./sim --gpu=glsl
```

Host code manages explicit device memory through `dedukt.gpu` (`bufAllocF64`, `bufUploadF64`, `dispatch1DF64`, `dispatch2In1DF64`, `bufDownloadF64`, `bufFreeF64`), all carrying `{side, ffi}` effects so device mutations can never leak into `@pure` or proof contexts.

## What's Next

In the final chapter, [Chapter 12: C/C++ Interop, Packages, and Literate LaTeX Publishing](12-ffi-packages-and-publishing), you will export DeduKt libraries to C, manage external Git packages with `dedukt pkg`, and publish literate `.dk` files directly to LaTeX.
