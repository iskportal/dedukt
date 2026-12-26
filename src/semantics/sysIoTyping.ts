import type { CallExpr } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { Type } from './Type.ts';
import { T_BOOL, T_FLOAT64, T_INT, T_STRING, T_UNIT } from './types.ts';
const listOf = (element: Type): Type => ({ kind: 'List', element });

export interface BuiltinOpSignature {
  readonly argCount: number;
  readonly ret: Type;
  /** Whether invoking this op performs host I/O, OS mutation, or FFI (disallowed in `@pure`). */
  readonly impure: boolean;
}

export const M20_BUILTIN_SIGNATURES: Readonly<Record<string, BuiltinOpSignature>> = {
  // Core String, List & Conversion primitives (pure)
  strConcat: { argCount: 2, ret: T_STRING, impure: false },
  strLen: { argCount: 1, ret: T_INT, impure: false },
  strSlice: { argCount: 3, ret: T_STRING, impure: false },
  strCharAt: { argCount: 2, ret: T_STRING, impure: false },
  strIndexOf: { argCount: 2, ret: T_INT, impure: false },
  strSplit: { argCount: 2, ret: listOf(T_STRING), impure: false },
  strJoin: { argCount: 2, ret: T_STRING, impure: false },
  strReplace: { argCount: 3, ret: T_STRING, impure: false },
  strTrim: { argCount: 1, ret: T_STRING, impure: false },
  strStartsWith: { argCount: 2, ret: T_BOOL, impure: false },
  strEndsWith: { argCount: 2, ret: T_BOOL, impure: false },
  intToStr: { argCount: 1, ret: T_STRING, impure: false },
  strToInt: { argCount: 1, ret: T_INT, impure: false },
  floatToStr: { argCount: 1, ret: T_STRING, impure: false },
  listEmptyInt: { argCount: 0, ret: listOf(T_INT), impure: false },
  listEmptyStr: { argCount: 0, ret: listOf(T_STRING), impure: false },
  listEmptyF64: { argCount: 0, ret: listOf(T_FLOAT64), impure: false },
  listLen: { argCount: 1, ret: T_INT, impure: false },
  listGet: { argCount: 2, ret: T_STRING, impure: false }, // refined dynamically in synthM20BuiltinOp
  listPush: { argCount: 2, ret: listOf(T_STRING), impure: false }, // refined dynamically
  listConcat: { argCount: 2, ret: listOf(T_STRING), impure: false }, // refined dynamically

  // dedukt.sys — Pure path algebra & deterministic RNG
  sysPathJoin: { argCount: 2, ret: T_STRING, impure: false },
  sysPathDirname: { argCount: 1, ret: T_STRING, impure: false },
  sysPathBasename: { argCount: 1, ret: T_STRING, impure: false },
  sysPathExt: { argCount: 1, ret: T_STRING, impure: false },
  sysPathNormalize: { argCount: 1, ret: T_STRING, impure: false },
  sysRngNext: { argCount: 1, ret: T_INT, impure: false },
  sysRngNextState: { argCount: 1, ret: T_INT, impure: false },
  sysRngSplit: { argCount: 2, ret: T_INT, impure: false },
  sysRngFloat64: { argCount: 1, ret: T_FLOAT64, impure: false },

  // dedukt.sys — Impure OS / Environment / Hardware / Process
  sysArgs: { argCount: 0, ret: listOf(T_STRING), impure: true },
  sysEnvGet: { argCount: 1, ret: T_STRING, impure: true },
  sysEnvHas: { argCount: 1, ret: T_BOOL, impure: true },
  sysCwd: { argCount: 0, ret: T_STRING, impure: true },
  sysPlatformOs: { argCount: 0, ret: T_STRING, impure: true },
  sysPlatformArch: { argCount: 0, ret: T_STRING, impure: true },
  sysCpuCount: { argCount: 0, ret: T_INT, impure: true },
  sysTimeMonotonicNs: { argCount: 0, ret: T_INT, impure: true },
  sysTimeWallMs: { argCount: 0, ret: T_INT, impure: true },
  sysExecStatus: { argCount: 2, ret: T_INT, impure: true },
  sysExecStdout: { argCount: 2, ret: T_STRING, impure: true },

  // dedukt.io — Pure codec & hashing
  ioSha256: { argCount: 1, ret: T_STRING, impure: false },
  ioJsonStringify: { argCount: 1, ret: T_STRING, impure: false },

  // dedukt.io — Impure FS & Streams
  ioReadFile: { argCount: 1, ret: T_STRING, impure: true },
  ioWriteFile: { argCount: 2, ret: T_UNIT, impure: true },
  ioAppendFile: { argCount: 2, ret: T_UNIT, impure: true },
  ioFileExists: { argCount: 1, ret: T_BOOL, impure: true },
  ioRemoveFile: { argCount: 1, ret: T_UNIT, impure: true },
  ioMkdirAll: { argCount: 1, ret: T_UNIT, impure: true },
  ioReadDir: { argCount: 1, ret: listOf(T_STRING), impure: true },
  ioReadBytes: { argCount: 1, ret: listOf(T_INT), impure: true },
  ioWriteBytes: { argCount: 2, ret: T_UNIT, impure: true },
  ioPrint: { argCount: 1, ret: T_UNIT, impure: true },
  ioEprintln: { argCount: 1, ret: T_UNIT, impure: true },

  // dedukt.hpc — SIMD Vector Ops (pure)
  simdVecAddF64: { argCount: 2, ret: listOf(T_FLOAT64), impure: false },
  simdVecMulF64: { argCount: 2, ret: listOf(T_FLOAT64), impure: false },
  simdVecSaxpyF64: { argCount: 3, ret: listOf(T_FLOAT64), impure: false },
  simdVecDotF64: { argCount: 2, ret: T_FLOAT64, impure: false },
  simdVecSumF64: { argCount: 1, ret: T_FLOAT64, impure: false },
  simdWidthF64: { argCount: 0, ret: T_INT, impure: false },

  // dedukt.hpc — Native AtomicI64, ChannelI64 & Structured Parallel Loops
  hpcAtomicNew: { argCount: 1, ret: T_INT, impure: true },
  hpcAtomicLoad: { argCount: 1, ret: T_INT, impure: true },
  hpcAtomicStore: { argCount: 2, ret: T_UNIT, impure: true },
  hpcAtomicAdd: { argCount: 2, ret: T_INT, impure: true },
  hpcAtomicCas: { argCount: 3, ret: T_BOOL, impure: true },
  hpcChanNew: { argCount: 1, ret: T_INT, impure: true },
  hpcChanSend: { argCount: 2, ret: T_BOOL, impure: true },
  hpcChanRecv: { argCount: 1, ret: T_INT, impure: true },
  hpcChanLen: { argCount: 1, ret: T_INT, impure: true },
  hpcChanClose: { argCount: 1, ret: T_UNIT, impure: true },
  hpcParFor: { argCount: 2, ret: T_UNIT, impure: true },
  hpcParReduceF64: { argCount: 2, ret: T_FLOAT64, impure: false },

  // dedukt.gpu — Device Buffers & @kernel Host Dispatch
  gpuDeviceCount: { argCount: 0, ret: T_INT, impure: true },
  gpuBackendName: { argCount: 0, ret: T_STRING, impure: true },
  gpuBufAllocF64: { argCount: 1, ret: T_INT, impure: true },
  gpuBufLenF64: { argCount: 1, ret: T_INT, impure: true },
  gpuBufUploadF64: { argCount: 2, ret: T_UNIT, impure: true },
  gpuBufDownloadF64: { argCount: 1, ret: listOf(T_FLOAT64), impure: true },
  gpuBufFreeF64: { argCount: 1, ret: T_UNIT, impure: true },
  gpuDispatch1DF64: { argCount: 3, ret: T_UNIT, impure: true },
  gpuDispatch2In1DF64: { argCount: 4, ret: T_UNIT, impure: true },

  // dedukt.hpc — Deterministic fixed-tree parallel reduction
  hpcSumRangeF64: { argCount: 1, ret: T_FLOAT64, impure: false },
};

export const M20_BUILTIN_OP_NAMES: readonly string[] = Object.keys(M20_BUILTIN_SIGNATURES);

/**
 * Type-checks an M20 builtin call. Returns `null` if `op` is not an M20 builtin.
 */
export function synthM20BuiltinOp(
  op: string,
  call: CallExpr,
  argTypes: readonly Type[],
  inPureOrProof: boolean,
): Type | null {
  const sig = M20_BUILTIN_SIGNATURES[op];
  if (!sig) return null;

  if (argTypes.length !== sig.argCount) {
    throw new DeduktDiagnosticError(
      'E4030',
      call.span,
      `'${op}' expects ${sig.argCount} argument(s), got ${argTypes.length}`,
    );
  }

  if (sig.impure && inPureOrProof) {
    throw new DeduktDiagnosticError(
      'E7001',
      call.span,
      `[INTF-FFI-001] impure I/O or system intrinsic '${op}' cannot be called in a @pure/@total or --proof context`,
    );
  }

  // Polymorphic list operations preserve element type
  if (op === 'listGet') {
    const t0 = argTypes[0];
    return t0.kind === 'List' ? t0.element : T_INT;
  }
  if (op === 'listPush') {
    const t0 = argTypes[0];
    return t0.kind === 'List' ? t0 : listOf(argTypes[1]);
  }
  if (op === 'listConcat') {
    const t0 = argTypes[0];
    return t0.kind === 'List' ? t0 : argTypes[1];
  }

  return sig.ret;
}
