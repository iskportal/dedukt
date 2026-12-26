import type { Value } from './Value.ts';
import type { Env } from './Env.ts';

const V_UNIT: Value = { kind: 'UnitVal' };

function asInt(v: Value | undefined, fn: string): bigint {
  if (!v || v.kind !== 'IntVal') throw new Error(`${fn}: expected Int argument`);
  return v.value;
}

function asFloat(v: Value | undefined, fn: string): number {
  if (!v) throw new Error(`${fn}: missing Float64 argument`);
  if (v.kind === 'FloatVal') return v.value;
  if (v.kind === 'IntVal') return Number(v.value);
  throw new Error(`${fn}: expected Float64 argument`);
}

function asFloatList(v: Value | undefined, fn: string): number[] {
  if (!v || v.kind !== 'ListVal') throw new Error(`${fn}: expected List<Float64> argument`);
  return v.elements.map((e) => asFloat(e, fn));
}

function fixedTreeSum(arr: readonly number[], lo: number, hi: number): number {
  const len = hi - lo;
  if (len <= 0) return 0.0;
  if (len === 1) return arr[lo];
  const mid = lo + (len >> 1);
  return fixedTreeSum(arr, lo, mid) + fixedTreeSum(arr, mid, hi);
}

/**
 * Registers M23 HPC builtins into the abstract machine environment:
 * - Portable SIMD vector ops (`simd*`)
 * - Handle-based native-parity `AtomicI64` (`hpcAtomic*`) & bounded `ChannelI64` (`hpcChan*`)
 * - GPU compute `DeviceBuffer<Float64>` & `@kernel` host dispatch (`gpu*`)
 *
 * Note: Closure-accepting `parFor`, `parReduceF64`, and `gpuDispatch*` are handled
 * inside `CoreAbstractMachine.tryApplyHpcBuiltin` so they can invoke DeduKt `ClosVal`s.
 */
export function registerM23HpcBuiltins(env: Env): {
  readonly atomics: Map<bigint, bigint>;
  readonly channels: Map<bigint, { cap: number; queue: bigint[]; closed: boolean }>;
  readonly gpuBuffers: Map<bigint, Float64Array>;
} {
  let nextAtomicId = 1n;
  let nextChanId = 1n;
  let nextGpuBufId = 1n;
  const atomics = new Map<bigint, bigint>();
  const channels = new Map<bigint, { cap: number; queue: bigint[]; closed: boolean }>();
  const gpuBuffers = new Map<bigint, Float64Array>();

  const entries: readonly [string, (args: readonly Value[]) => Value][] = [
    // ------------------------------------------------------------------------
    // Portable SIMD Vector Operations (Float64)
    // ------------------------------------------------------------------------
    [
      'simdVecAddF64',
      (a) => {
        const xs = asFloatList(a[0], 'simdVecAddF64');
        const ys = asFloatList(a[1], 'simdVecAddF64');
        const n = Math.min(xs.length, ys.length);
        const out: Value[] = new Array(n);
        for (let i = 0; i < n; i++) out[i] = { kind: 'FloatVal', value: xs[i] + ys[i] };
        return { kind: 'ListVal', elements: out };
      },
    ],
    [
      'simdVecMulF64',
      (a) => {
        const xs = asFloatList(a[0], 'simdVecMulF64');
        const ys = asFloatList(a[1], 'simdVecMulF64');
        const n = Math.min(xs.length, ys.length);
        const out: Value[] = new Array(n);
        for (let i = 0; i < n; i++) out[i] = { kind: 'FloatVal', value: xs[i] * ys[i] };
        return { kind: 'ListVal', elements: out };
      },
    ],
    [
      'simdVecSaxpyF64',
      (a) => {
        const alpha = asFloat(a[0], 'simdVecSaxpyF64');
        const xs = asFloatList(a[1], 'simdVecSaxpyF64');
        const ys = asFloatList(a[2], 'simdVecSaxpyF64');
        const n = Math.min(xs.length, ys.length);
        const out: Value[] = new Array(n);
        for (let i = 0; i < n; i++) out[i] = { kind: 'FloatVal', value: alpha * xs[i] + ys[i] };
        return { kind: 'ListVal', elements: out };
      },
    ],
    [
      'simdVecDotF64',
      (a) => {
        const xs = asFloatList(a[0], 'simdVecDotF64');
        const ys = asFloatList(a[1], 'simdVecDotF64');
        const n = Math.min(xs.length, ys.length);
        const prod = new Array<number>(n);
        for (let i = 0; i < n; i++) prod[i] = xs[i] * ys[i];
        return { kind: 'FloatVal', value: fixedTreeSum(prod, 0, n) };
      },
    ],
    [
      'simdVecSumF64',
      (a) => {
        const xs = asFloatList(a[0], 'simdVecSumF64');
        return { kind: 'FloatVal', value: fixedTreeSum(xs, 0, xs.length) };
      },
    ],
    ['simdWidthF64', () => ({ kind: 'IntVal', value: 4n })],

    // ------------------------------------------------------------------------
    // Native-Parity AtomicI64 (`<stdatomic.h>` in C runtime)
    // ------------------------------------------------------------------------
    [
      'hpcAtomicNew',
      (a) => {
        const id = nextAtomicId++;
        atomics.set(id, asInt(a[0], 'hpcAtomicNew'));
        return { kind: 'IntVal', value: id };
      },
    ],
    [
      'hpcAtomicLoad',
      (a) => ({ kind: 'IntVal', value: atomics.get(asInt(a[0], 'hpcAtomicLoad')) ?? 0n }),
    ],
    [
      'hpcAtomicStore',
      (a) => {
        atomics.set(asInt(a[0], 'hpcAtomicStore'), asInt(a[1], 'hpcAtomicStore'));
        return V_UNIT;
      },
    ],
    [
      'hpcAtomicAdd',
      (a) => {
        const id = asInt(a[0], 'hpcAtomicAdd');
        const prev = atomics.get(id) ?? 0n;
        atomics.set(id, prev + asInt(a[1], 'hpcAtomicAdd'));
        return { kind: 'IntVal', value: prev };
      },
    ],
    [
      'hpcAtomicCas',
      (a) => {
        const id = asInt(a[0], 'hpcAtomicCas');
        const expected = asInt(a[1], 'hpcAtomicCas');
        const desired = asInt(a[2], 'hpcAtomicCas');
        const cur = atomics.get(id) ?? 0n;
        if (cur === expected) {
          atomics.set(id, desired);
          return { kind: 'BoolVal', value: true };
        }
        return { kind: 'BoolVal', value: false };
      },
    ],

    // ------------------------------------------------------------------------
    // Native-Parity Bounded MPMC ChannelI64 (`pthread_mutex`/`cond` in C runtime)
    // ------------------------------------------------------------------------
    [
      'hpcChanNew',
      (a) => {
        const id = nextChanId++;
        const cap = Math.max(1, Number(asInt(a[0], 'hpcChanNew')));
        channels.set(id, { cap, queue: [], closed: false });
        return { kind: 'IntVal', value: id };
      },
    ],
    [
      'hpcChanSend',
      (a) => {
        const ch = channels.get(asInt(a[0], 'hpcChanSend'));
        if (!ch || ch.closed || ch.queue.length >= ch.cap) return { kind: 'BoolVal', value: false };
        ch.queue.push(asInt(a[1], 'hpcChanSend'));
        return { kind: 'BoolVal', value: true };
      },
    ],
    [
      'hpcChanRecv',
      (a) => {
        const ch = channels.get(asInt(a[0], 'hpcChanRecv'));
        if (!ch || ch.queue.length === 0) return { kind: 'IntVal', value: 0n };
        return { kind: 'IntVal', value: ch.queue.shift()! };
      },
    ],
    [
      'hpcChanLen',
      (a) => {
        const ch = channels.get(asInt(a[0], 'hpcChanLen'));
        return { kind: 'IntVal', value: BigInt(ch ? ch.queue.length : 0) };
      },
    ],
    [
      'hpcChanClose',
      (a) => {
        const ch = channels.get(asInt(a[0], 'hpcChanClose'));
        if (ch) ch.closed = true;
        return V_UNIT;
      },
    ],

    // ------------------------------------------------------------------------
    // GPU Compute Device Buffers & Backend Discovery (`dedukt.gpu`)
    // ------------------------------------------------------------------------
    ['gpuDeviceCount', () => ({ kind: 'IntVal', value: 1n })],
    ['gpuBackendName', () => ({ kind: 'StringVal', value: 'cpu-simd-fallback' })],
    [
      'gpuBufAllocF64',
      (a) => {
        const n = Math.max(0, Number(asInt(a[0], 'gpuBufAllocF64')));
        const id = nextGpuBufId++;
        gpuBuffers.set(id, new Float64Array(n));
        return { kind: 'IntVal', value: id };
      },
    ],
    [
      'gpuBufLenF64',
      (a) => {
        const buf = gpuBuffers.get(asInt(a[0], 'gpuBufLenF64'));
        return { kind: 'IntVal', value: BigInt(buf ? buf.length : 0) };
      },
    ],
    [
      'gpuBufUploadF64',
      (a) => {
        const id = asInt(a[0], 'gpuBufUploadF64');
        const vals = asFloatList(a[1], 'gpuBufUploadF64');
        const buf = gpuBuffers.get(id);
        if (buf) {
          const n = Math.min(buf.length, vals.length);
          for (let i = 0; i < n; i++) buf[i] = vals[i];
        }
        return V_UNIT;
      },
    ],
    [
      'gpuBufDownloadF64',
      (a) => {
        const buf = gpuBuffers.get(asInt(a[0], 'gpuBufDownloadF64'));
        if (!buf) return { kind: 'ListVal', elements: [] };
        const elems: Value[] = new Array(buf.length);
        for (let i = 0; i < buf.length; i++) elems[i] = { kind: 'FloatVal', value: buf[i] };
        return { kind: 'ListVal', elements: elems };
      },
    ],
    [
      'gpuBufFreeF64',
      (a) => {
        gpuBuffers.delete(asInt(a[0], 'gpuBufFreeF64'));
        return V_UNIT;
      },
    ],

    // Placeholder entries for closure-accepting HPC/GPU dispatchers (handled in CoreAbstractMachine)
    ['hpcParFor', () => V_UNIT],
    ['hpcParReduceF64', () => ({ kind: 'FloatVal', value: 0.0 })],
    ['gpuDispatch1DF64', () => V_UNIT],
    ['gpuDispatch2In1DF64', () => V_UNIT],
  ];

  for (const [name, impl] of entries) {
    const val: Value = { kind: 'BuiltinFnVal', name, impl };
    env.set(`op:${name}`, { kind: 'Val', value: val });
    env.set(`builtin:${name}`, { kind: 'Val', value: val });
  }

  return { atomics, channels, gpuBuffers };
}
