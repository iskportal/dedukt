import { createHash } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { cpus, arch as osArch, platform as osPlatform } from 'node:os';
import { basename, dirname, extname, join, normalize } from 'node:path';
import type { Value } from './Value.ts';
import type { Env } from './Env.ts';

const V_UNIT: Value = { kind: 'UnitVal' };
const U64_MASK = 0xffffffffffffffffn;

function asStr(v: Value | undefined, fn: string): string {
  if (!v || v.kind !== 'StringVal') {
    throw new Error(`${fn}: expected String argument`);
  }
  return v.value;
}

function asInt(v: Value | undefined, fn: string): bigint {
  if (!v || v.kind !== 'IntVal') {
    throw new Error(`${fn}: expected Int argument`);
  }
  return v.value;
}

function asFloat(v: Value | undefined, fn: string): number {
  if (!v) throw new Error(`${fn}: missing numeric argument`);
  if (v.kind === 'FloatVal') return v.value;
  if (v.kind === 'IntVal') return Number(v.value);
  throw new Error(`${fn}: expected Float64 argument`);
}

function asList(v: Value | undefined, fn: string): readonly Value[] {
  if (!v || v.kind !== 'ListVal') {
    throw new Error(`${fn}: expected List argument`);
  }
  return v.elements;
}

/**
 * Deterministic 64-bit SplitMix64 step — bit-identical to `dk_rng_next` in `runtime/c/dedukt_rt.h`.
 * Operates on unsigned 64-bit state represented as BigInt masked to 64 bits.
 */
export function splitMix64Next(seed: bigint): { readonly state: bigint; readonly output: bigint } {
  const nextState = (seed + 0x9e3779b97f4a7c15n) & U64_MASK;
  let z = nextState;
  z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & U64_MASK;
  z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & U64_MASK;
  z = (z ^ (z >> 31n)) & U64_MASK;
  return { state: nextState, output: z };
}

/** Deterministic stream splitting: derives an independent child seed from `(seed, streamId)`. */
export function splitMix64Split(seed: bigint, streamId: bigint): bigint {
  const mixed = (seed ^ ((streamId * 0x9e3779b97f4a7c15n) & U64_MASK)) & U64_MASK;
  return splitMix64Next(mixed).output;
}

/** Converts a 64-bit unsigned word to a uniform Float64 in `[0.0, 1.0)` using the top 53 bits. */
export function u64ToUnitFloat64(word: bigint): number {
  const top53 = Number((word & U64_MASK) >> 11n);
  return top53 * (1.0 / 9007199254740992.0); // 2^-53
}

function valueToJson(v: Value): unknown {
  switch (v.kind) {
    case 'IntVal':
      return Number(v.value);
    case 'FloatVal':
      return v.value;
    case 'BoolVal':
      return v.value;
    case 'StringVal':
      return v.value;
    case 'UnitVal':
      return null;
    case 'ListVal':
      return v.elements.map(valueToJson);
    case 'TupleVal':
      return v.elements.map(valueToJson);
    case 'OptionVal':
      return v.isSome && v.value ? valueToJson(v.value) : null;
    default:
      return String(v.kind);
  }
}

export interface SysIoHostContext {
  readonly stdout: string[];
  readonly stderr: string[];
  readonly argv: readonly string[];
}

/**
 * Registers all M20 `dedukt.core` (string/list/conversion), `dedukt.sys`,
 * `dedukt.io`, and `dedukt.hpc` runtime intrinsics into the abstract machine environment.
 */
export function registerSysIoBuiltins(env: Env, host: SysIoHostContext): void {
  const entries: readonly [string, (args: readonly Value[]) => Value][] = [
    // ------------------------------------------------------------------------
    // Core String, List & Numeric Conversion Primitives (self-hosting foundation)
    // ------------------------------------------------------------------------
    ['strConcat', (a) => ({ kind: 'StringVal', value: asStr(a[0], 'strConcat') + asStr(a[1], 'strConcat') })],
    ['strLen', (a) => ({ kind: 'IntVal', value: BigInt(asStr(a[0], 'strLen').length) })],
    [
      'strSlice',
      (a) => {
        const s = asStr(a[0], 'strSlice');
        const start = Number(asInt(a[1], 'strSlice'));
        const end = Number(asInt(a[2], 'strSlice'));
        return { kind: 'StringVal', value: s.slice(start, end) };
      },
    ],
    [
      'strCharAt',
      (a) => {
        const s = asStr(a[0], 'strCharAt');
        const idx = Number(asInt(a[1], 'strCharAt'));
        return { kind: 'StringVal', value: idx >= 0 && idx < s.length ? s[idx] : '' };
      },
    ],
    [
      'strIndexOf',
      (a) => ({
        kind: 'IntVal',
        value: BigInt(asStr(a[0], 'strIndexOf').indexOf(asStr(a[1], 'strIndexOf'))),
      }),
    ],
    [
      'strSplit',
      (a) => {
        const parts = asStr(a[0], 'strSplit').split(asStr(a[1], 'strSplit'));
        return { kind: 'ListVal', elements: parts.map((p) => ({ kind: 'StringVal', value: p })) };
      },
    ],
    [
      'strJoin',
      (a) => {
        const elems = asList(a[0], 'strJoin').map((e) => asStr(e, 'strJoin'));
        return { kind: 'StringVal', value: elems.join(asStr(a[1], 'strJoin')) };
      },
    ],
    [
      'strReplace',
      (a) => ({
        kind: 'StringVal',
        value: asStr(a[0], 'strReplace').split(asStr(a[1], 'strReplace')).join(asStr(a[2], 'strReplace')),
      }),
    ],
    ['strTrim', (a) => ({ kind: 'StringVal', value: asStr(a[0], 'strTrim').trim() })],
    [
      'strStartsWith',
      (a) => ({ kind: 'BoolVal', value: asStr(a[0], 'strStartsWith').startsWith(asStr(a[1], 'strStartsWith')) }),
    ],
    [
      'strEndsWith',
      (a) => ({ kind: 'BoolVal', value: asStr(a[0], 'strEndsWith').endsWith(asStr(a[1], 'strEndsWith')) }),
    ],
    ['intToStr', (a) => ({ kind: 'StringVal', value: asInt(a[0], 'intToStr').toString() })],
    [
      'strToInt',
      (a) => {
        const raw = asStr(a[0], 'strToInt').trim();
        if (!/^-?\d+$/.test(raw)) {
          throw new Error(`strToInt: invalid integer '${raw}'`);
        }
        return { kind: 'IntVal', value: BigInt(raw) };
      },
    ],
    ['floatToStr', (a) => ({ kind: 'StringVal', value: String(asFloat(a[0], 'floatToStr')) })],
    ['listEmptyInt', () => ({ kind: 'ListVal', elements: [] })],
    ['listEmptyStr', () => ({ kind: 'ListVal', elements: [] })],
    ['listEmptyF64', () => ({ kind: 'ListVal', elements: [] })],
    ['listLen', (a) => ({ kind: 'IntVal', value: BigInt(asList(a[0], 'listLen').length) })],
    [
      'listGet',
      (a) => {
        const xs = asList(a[0], 'listGet');
        const idx = Number(asInt(a[1], 'listGet'));
        if (idx < 0 || idx >= xs.length) {
          throw new Error(`listGet: index ${idx} out of bounds for length ${xs.length}`);
        }
        return xs[idx];
      },
    ],
    [
      'listPush',
      (a) => {
        const xs = asList(a[0], 'listPush');
        return { kind: 'ListVal', elements: [...xs, a[1] ?? V_UNIT] };
      },
    ],
    [
      'listConcat',
      (a) => ({
        kind: 'ListVal',
        elements: [...asList(a[0], 'listConcat'), ...asList(a[1], 'listConcat')],
      }),
    ],

    // ------------------------------------------------------------------------
    // dedukt.sys — Path Algebra, Environment, Platform, Time, RNG, Process
    // ------------------------------------------------------------------------
    ['sysPathJoin', (a) => ({ kind: 'StringVal', value: join(asStr(a[0], 'sysPathJoin'), asStr(a[1], 'sysPathJoin')) })],
    ['sysPathDirname', (a) => ({ kind: 'StringVal', value: dirname(asStr(a[0], 'sysPathDirname')) })],
    ['sysPathBasename', (a) => ({ kind: 'StringVal', value: basename(asStr(a[0], 'sysPathBasename')) })],
    ['sysPathExt', (a) => ({ kind: 'StringVal', value: extname(asStr(a[0], 'sysPathExt')) })],
    ['sysPathNormalize', (a) => ({ kind: 'StringVal', value: normalize(asStr(a[0], 'sysPathNormalize')) })],
    [
      'sysArgs',
      () => ({
        kind: 'ListVal',
        elements: host.argv.map((s) => ({ kind: 'StringVal', value: s })),
      }),
    ],
    [
      'sysEnvGet',
      (a) => {
        const key = asStr(a[0], 'sysEnvGet');
        const val = process.env[key];
        return { kind: 'StringVal', value: val ?? '' };
      },
    ],
    [
      'sysEnvHas',
      (a) => ({
        kind: 'BoolVal',
        value: Object.prototype.hasOwnProperty.call(process.env, asStr(a[0], 'sysEnvHas')),
      }),
    ],
    ['sysCwd', () => ({ kind: 'StringVal', value: process.cwd() })],
    ['sysPlatformOs', () => ({ kind: 'StringVal', value: osPlatform() })],
    ['sysPlatformArch', () => ({ kind: 'StringVal', value: osArch() })],
    ['sysCpuCount', () => ({ kind: 'IntVal', value: BigInt(Math.max(1, cpus().length)) })],
    ['sysTimeMonotonicNs', () => ({ kind: 'IntVal', value: process.hrtime.bigint() })],
    ['sysTimeWallMs', () => ({ kind: 'IntVal', value: BigInt(Date.now()) })],
    [
      'sysRngNext',
      (a) => {
        const { output } = splitMix64Next(asInt(a[0], 'sysRngNext'));
        // Signed 64-bit view matching C int64_t / BigInt parity
        const signed = BigInt.asIntN(64, output);
        return { kind: 'IntVal', value: signed };
      },
    ],
    [
      'sysRngNextState',
      (a) => {
        const { state } = splitMix64Next(asInt(a[0], 'sysRngNextState'));
        return { kind: 'IntVal', value: BigInt.asIntN(64, state) };
      },
    ],
    [
      'sysRngSplit',
      (a) => {
        const child = splitMix64Split(asInt(a[0], 'sysRngSplit'), asInt(a[1], 'sysRngSplit'));
        return { kind: 'IntVal', value: BigInt.asIntN(64, child) };
      },
    ],
    [
      'sysRngFloat64',
      (a) => {
        const { output } = splitMix64Next(asInt(a[0], 'sysRngFloat64'));
        return { kind: 'FloatVal', value: u64ToUnitFloat64(output) };
      },
    ],
    [
      'sysExecStatus',
      (a) => {
        const cmd = asStr(a[0], 'sysExecStatus');
        const args = asList(a[1], 'sysExecStatus').map((v) => asStr(v, 'sysExecStatus'));
        const res = spawnSync(cmd, args, { encoding: 'utf8' });
        return { kind: 'IntVal', value: BigInt(res.status ?? -1) };
      },
    ],
    [
      'sysExecStdout',
      (a) => {
        const cmd = asStr(a[0], 'sysExecStdout');
        const args = asList(a[1], 'sysExecStdout').map((v) => asStr(v, 'sysExecStdout'));
        const res = spawnSync(cmd, args, { encoding: 'utf8' });
        return { kind: 'StringVal', value: res.stdout ?? '' };
      },
    ],

    // ------------------------------------------------------------------------
    // dedukt.io — Filesystem, Binary Bytes, SHA-256, JSON, Streams
    // ------------------------------------------------------------------------
    ['ioReadFile', (a) => ({ kind: 'StringVal', value: readFileSync(asStr(a[0], 'ioReadFile'), 'utf8') })],
    [
      'ioWriteFile',
      (a) => {
        writeFileSync(asStr(a[0], 'ioWriteFile'), asStr(a[1], 'ioWriteFile'), 'utf8');
        return V_UNIT;
      },
    ],
    [
      'ioAppendFile',
      (a) => {
        appendFileSync(asStr(a[0], 'ioAppendFile'), asStr(a[1], 'ioAppendFile'), 'utf8');
        return V_UNIT;
      },
    ],
    ['ioFileExists', (a) => ({ kind: 'BoolVal', value: existsSync(asStr(a[0], 'ioFileExists')) })],
    [
      'ioRemoveFile',
      (a) => {
        rmSync(asStr(a[0], 'ioRemoveFile'), { force: true });
        return V_UNIT;
      },
    ],
    [
      'ioMkdirAll',
      (a) => {
        mkdirSync(asStr(a[0], 'ioMkdirAll'), { recursive: true });
        return V_UNIT;
      },
    ],
    [
      'ioReadDir',
      (a) => {
        const names = readdirSync(asStr(a[0], 'ioReadDir')).sort();
        return { kind: 'ListVal', elements: names.map((n) => ({ kind: 'StringVal', value: n })) };
      },
    ],
    [
      'ioReadBytes',
      (a) => {
        const buf = readFileSync(asStr(a[0], 'ioReadBytes'));
        const elems: Value[] = [];
        for (let i = 0; i < buf.length; i++) {
          elems.push({ kind: 'IntVal', value: BigInt(buf[i]) });
        }
        return { kind: 'ListVal', elements: elems };
      },
    ],
    [
      'ioWriteBytes',
      (a) => {
        const path = asStr(a[0], 'ioWriteBytes');
        const elems = asList(a[1], 'ioWriteBytes');
        const buf = Buffer.alloc(elems.length);
        for (let i = 0; i < elems.length; i++) {
          buf[i] = Number(asInt(elems[i], 'ioWriteBytes')) & 0xff;
        }
        writeFileSync(path, buf);
        return V_UNIT;
      },
    ],
    [
      'ioSha256',
      (a) => ({
        kind: 'StringVal',
        value: createHash('sha256').update(asStr(a[0], 'ioSha256'), 'utf8').digest('hex'),
      }),
    ],
    ['ioJsonStringify', (a) => ({ kind: 'StringVal', value: JSON.stringify(valueToJson(a[0] ?? V_UNIT)) })],
    [
      'ioPrint',
      (a) => {
        host.stdout.push(asStr(a[0], 'ioPrint'));
        return V_UNIT;
      },
    ],
    [
      'ioEprintln',
      (a) => {
        host.stderr.push(asStr(a[0], 'ioEprintln'));
        return V_UNIT;
      },
    ],

    // ------------------------------------------------------------------------
    // dedukt.hpc — Deterministic Fixed-Tree Parallel Sum (`[NUM-PAR-001]`)
    // ------------------------------------------------------------------------
    [
      'hpcSumRangeF64',
      (a) => {
        const n = Number(asInt(a[0], 'hpcSumRangeF64'));
        if (n <= 0) return { kind: 'FloatVal', value: 0.0 };
        // Fixed-tree pairwise summation matching C runtime `dk_hpc_sum_range_f64`
        const arr = new Float64Array(n);
        for (let i = 0; i < n; i++) arr[i] = i + 1;
        const reduceTree = (lo: number, hi: number): number => {
          const len = hi - lo;
          if (len <= 0) return 0.0;
          if (len === 1) return arr[lo];
          const mid = lo + (len >> 1);
          return reduceTree(lo, mid) + reduceTree(mid, hi);
        };
        return { kind: 'FloatVal', value: reduceTree(0, n) };
      },
    ],
  ];

  for (const [name, impl] of entries) {
    const val: Value = { kind: 'BuiltinFnVal', name, impl };
    env.set(`op:${name}`, { kind: 'Val', value: val });
    env.set(`builtin:${name}`, { kind: 'Val', value: val });
  }
}
