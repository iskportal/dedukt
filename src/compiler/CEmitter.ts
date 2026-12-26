import type { DkIrExpr, DkIrFunction, DkIrProgram, DkIrStmt, DkIrType } from './DkIr.ts';

function cType(t: DkIrType): string {
  switch (t.kind) {
    case 'I64':
      return 'int64_t';
    case 'F64':
      return 'double';
    case 'Bool':
      return 'bool';
    case 'Str':
      return 'dk_str_t';
    case 'Unit':
      return 'void';
    case 'List':
      if (t.elem.kind === 'Str') return 'dk_list_str_t';
      if (t.elem.kind === 'F64') return 'dk_list_f64_t';
      return 'dk_list_i64_t';
    case 'Struct':
      return t.cName;
    case 'Func':
      return 'dk_closure_t';
  }
}

function listSuffix(listTy: DkIrType): 'i64' | 'f64' | 'str' {
  if (listTy.kind === 'List') {
    if (listTy.elem.kind === 'Str') return 'str';
    if (listTy.elem.kind === 'F64') return 'f64';
  }
  return 'i64';
}

function escapeCString(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

function emitBuiltinCall(callee: string, args: readonly DkIrExpr[]): string {
  const a = args.map(emitExpr);
  if (callee === 'println') {
    if (args.length === 0) return 'printf("\\n")';
    const first = args[0];
    switch (first.type.kind) {
      case 'I64':
        return `dk_println_i64(${a[0]})`;
      case 'F64':
        return `dk_println_f64(${a[0]})`;
      case 'Bool':
        return `dk_println_bool(${a[0]})`;
      case 'Str':
        return `dk_println_str(${a[0]})`;
      default:
        return 'printf("()\\n")';
    }
  }

  // Type-specialized List builtins
  if (callee === 'listEmptyInt') return 'dk_list_i64_empty()';
  if (callee === 'listEmptyF64') return 'dk_list_f64_empty()';
  if (callee === 'listEmptyStr') return 'dk_list_str_empty()';
  if (callee === 'listLen') return `dk_list_${listSuffix(args[0].type)}_len(${a[0]})`;
  if (callee === 'listGet') return `dk_list_${listSuffix(args[0].type)}_get(${a[0]}, ${a[1]})`;
  if (callee === 'listPush') return `dk_list_${listSuffix(args[0].type)}_push(${a[0]}, ${a[1]})`;
  if (callee === 'listConcat') return `dk_list_${listSuffix(args[0].type)}_concat(${a[0]}, ${a[1]})`;

  const map: Record<string, string> = {
    strConcat: 'dk_str_concat',
    strLen: 'dk_str_len',
    strSlice: 'dk_str_slice',
    strCharAt: 'dk_str_char_at',
    strIndexOf: 'dk_str_index_of',
    strSplit: 'dk_str_split',
    strJoin: 'dk_str_join',
    strReplace: 'dk_str_replace',
    strTrim: 'dk_str_trim',
    strStartsWith: 'dk_str_starts_with',
    strEndsWith: 'dk_str_ends_with',
    intToStr: 'dk_int_to_str',
    strToInt: 'dk_str_to_int',
    floatToStr: 'dk_float_to_str',
    sysPathJoin: 'dk_sys_path_join',
    sysPathDirname: 'dk_sys_path_dirname',
    sysPathBasename: 'dk_sys_path_basename',
    sysPathExt: 'dk_sys_path_ext',
    sysPathNormalize: 'dk_sys_path_normalize',
    sysArgs: 'dk_sys_args',
    sysEnvGet: 'dk_sys_env_get',
    sysEnvHas: 'dk_sys_env_has',
    sysCwd: 'dk_sys_cwd',
    sysPlatformOs: 'dk_sys_platform_os',
    sysPlatformArch: 'dk_sys_platform_arch',
    sysCpuCount: 'dk_sys_cpu_count',
    sysTimeMonotonicNs: 'dk_sys_monotonic_ns',
    sysTimeWallMs: 'dk_sys_wall_ms',
    sysRngNext: 'dk_sys_rng_next',
    sysRngNextState: 'dk_sys_rng_next_state',
    sysRngSplit: 'dk_sys_rng_split',
    sysRngFloat64: 'dk_sys_rng_float64',
    sysExecStatus: 'dk_sys_exec_status',
    sysExecStdout: 'dk_sys_exec_stdout',
    ioReadFile: 'dk_io_read_file',
    ioWriteFile: 'dk_io_write_file',
    ioAppendFile: 'dk_io_append_file',
    ioFileExists: 'dk_io_file_exists',
    ioRemoveFile: 'dk_io_remove_file',
    ioMkdirAll: 'dk_io_mkdir_all',
    ioReadDir: 'dk_io_read_dir',
    ioReadBytes: 'dk_io_read_bytes',
    ioWriteBytes: 'dk_io_write_bytes',
    ioSha256: 'dk_io_sha256',
    ioJsonStringify: 'dk_io_json_stringify',
    ioPrint: 'dk_io_print',
    ioEprintln: 'dk_io_eprintln',
    hpcSumRangeF64: 'dk_hpc_sum_range_f64',
    simdVecAddF64: 'dk_simd_vec_add_f64',
    simdVecMulF64: 'dk_simd_vec_mul_f64',
    simdVecSaxpyF64: 'dk_simd_vec_saxpy_f64',
    simdVecDotF64: 'dk_simd_vec_dot_f64',
    simdVecSumF64: 'dk_simd_vec_sum_f64',
    simdWidthF64: 'dk_simd_width_f64',
    hpcAtomicNew: 'dk_atomic_i64_new',
    hpcAtomicLoad: 'dk_atomic_i64_load',
    hpcAtomicStore: 'dk_atomic_i64_store',
    hpcAtomicAdd: 'dk_atomic_i64_add',
    hpcAtomicCas: 'dk_atomic_i64_cas',
    hpcChanNew: 'dk_chan_i64_new',
    hpcChanSend: 'dk_chan_i64_send',
    hpcChanRecv: 'dk_chan_i64_recv',
    hpcChanLen: 'dk_chan_i64_len',
    hpcChanClose: 'dk_chan_i64_close',
    hpcParFor: 'dk_hpc_par_for',
    hpcParReduceF64: 'dk_hpc_par_reduce_f64',
    gpuDeviceCount: 'dk_gpu_device_count',
    gpuBackendName: 'dk_gpu_backend_name',
    gpuBufAllocF64: 'dk_gpu_buf_alloc_f64',
    gpuBufLenF64: 'dk_gpu_buf_len_f64',
    gpuBufUploadF64: 'dk_gpu_buf_upload_f64',
    gpuBufDownloadF64: 'dk_gpu_buf_download_f64',
    gpuBufFreeF64: 'dk_gpu_buf_free_f64',
    gpuDispatch1DF64: 'dk_gpu_dispatch_1d_f64',
    gpuDispatch2In1DF64: 'dk_gpu_dispatch_2in_1d_f64',
  };

  const cFn = map[callee] ?? callee;
  return `${cFn}(${a.join(', ')})`;
}

function emitExpr(e: DkIrExpr): string {
  switch (e.kind) {
    case 'IntLit':
      return `INT64_C(${e.value.toString()})`;
    case 'FloatLit':
      return Number.isInteger(e.value) ? `${e.value}.0` : String(e.value);
    case 'BoolLit':
      return e.value ? 'true' : 'false';
    case 'StrLit':
      return `dk_str_from_cstr("${escapeCString(e.value)}")`;
    case 'UnitLit':
      return '((void)0)';
    case 'Var':
      return e.name;
    case 'Unary':
      return `(${e.op}${emitExpr(e.operand)})`;
    case 'Binary': {
      if (e.op === '+' && e.left.type.kind === 'Str' && e.right.type.kind === 'Str') {
        return `dk_str_concat(${emitExpr(e.left)}, ${emitExpr(e.right)})`;
      }
      if (e.op === '==' && e.left.type.kind === 'Str' && e.right.type.kind === 'Str') {
        return `dk_str_eq(${emitExpr(e.left)}, ${emitExpr(e.right)})`;
      }
      if (e.op === '!=' && e.left.type.kind === 'Str' && e.right.type.kind === 'Str') {
        return `(!dk_str_eq(${emitExpr(e.left)}, ${emitExpr(e.right)}))`;
      }
      return `(${emitExpr(e.left)} ${e.op} ${emitExpr(e.right)})`;
    }
    case 'IfExpr':
      return `(${emitExpr(e.cond)} ? ${emitExpr(e.thenExpr)} : ${emitExpr(e.elseExpr)})`;
    case 'StructInit': {
      const inits = e.fields.map((f) => `.${f.name} = ${emitExpr(f.value)}`).join(', ');
      return `((${e.structCName}){ ${inits} })`;
    }
    case 'FieldGet':
      return `((${emitExpr(e.receiver)}).${e.field})`;
    case 'Closure': {
      if (!e.envStructName || e.captures.length === 0) {
        return `((dk_closure_t){ .fn = (void*)&${e.fnCName}, .env = NULL })`;
      }
      const inits = e.captures.map((c) => `.${c.name} = ${emitExpr(c.value)}`).join(', ');
      return `dk_make_${e.envStructName}((${e.envStructName}){ ${inits} })`;
    }
    case 'IndirectCall': {
      const fnRet = cType(e.type);
      const paramTypes = ['void*', ...e.args.map((a) => cType(a.type))].join(', ');
      const callArgs = e.args.map(emitExpr);
      const calleeStr = emitExpr(e.callee);
      // Avoid double evaluation via GCC/C11 statement-free helper when callee is a Var, or inline cast
      const allArgs = [`(${calleeStr}).env`, ...callArgs].join(', ');
      return `((${fnRet} (*)(${paramTypes}))(${calleeStr}).fn)(${allArgs})`;
    }
    case 'Call':
      if (e.isBuiltin) return emitBuiltinCall(e.callee, e.args);
      return `${e.callee}(${e.args.map(emitExpr).join(', ')})`;
  }
}

function emitStmts(stmts: readonly DkIrStmt[], indent: string): string[] {
  const out: string[] = [];
  for (const s of stmts) {
    switch (s.kind) {
      case 'Let':
        out.push(`${indent}${cType(s.type)} ${s.name} = ${emitExpr(s.init)};`);
        break;
      case 'Assign':
        out.push(`${indent}${s.name} = ${emitExpr(s.value)};`);
        break;
      case 'ExprStmt':
        if (s.expr.kind !== 'UnitLit') {
          out.push(`${indent}${emitExpr(s.expr)};`);
        }
        break;
      case 'Return':
        out.push(s.value ? `${indent}return ${emitExpr(s.value)};` : `${indent}return;`);
        break;
      case 'If':
        out.push(`${indent}if (${emitExpr(s.cond)}) {`);
        out.push(...emitStmts(s.thenBody, indent + '  '));
        if (s.elseBody.length > 0) {
          out.push(`${indent}} else {`);
          out.push(...emitStmts(s.elseBody, indent + '  '));
        }
        out.push(`${indent}}`);
        break;
      case 'While':
        out.push(`${indent}while (${emitExpr(s.cond)}) {`);
        out.push(...emitStmts(s.body, indent + '  '));
        out.push(`${indent}}`);
        break;
    }
  }
  return out;
}

function emitFnSignature(fn: DkIrFunction): string {
  const linkage = fn.isExport ? 'DEDUKT_EXPORT ' : 'static ';
  const paramsList: string[] = [];
  if (fn.closureEnvStruct !== null || fn.cName.startsWith('dk_closure_fn_')) {
    paramsList.push('void* __dk_env');
  }
  for (const p of fn.params) {
    paramsList.push(`${cType(p.type)} ${p.name}`);
  }
  const params = paramsList.length === 0 ? 'void' : paramsList.join(', ');
  return `${linkage}${cType(fn.returnType)} ${fn.cName}(${params})`;
}

export interface CEmitOptions {
  /** Whether to emit a `main()` entry point (true for binaries, false for shared/static libs). */
  readonly emitMain: boolean;
}

/**
 * Emits clean, deterministic C11/OpenMP source code from a verified `DkIrProgram`
 * including Context structs, persistent Lists, `while` loops, and capturing closures.
 */
export function emitC(program: DkIrProgram, options: CEmitOptions): string {
  const lines: string[] = [
    `/* Generated by DeduKt Native Compilation Kernel — ${program.entryModule} */`,
    '#include "dedukt_rt.h"',
    '',
  ];

  // Context struct typedefs
  for (const st of program.structs) {
    lines.push(`typedef struct {`);
    if (st.fields.length === 0) {
      lines.push('  int _empty;');
    } else {
      for (const f of st.fields) {
        lines.push(`  ${cType(f.type)} ${f.name};`);
      }
    }
    lines.push(`} ${st.cName};`, '');
  }

  // Closure environment structs + forward decls for lifted closure functions
  for (const fn of program.functions) {
    if (fn.closureEnvStruct && fn.closureCaptures.length > 0) {
      lines.push('typedef struct {');
      for (const cap of fn.closureCaptures) {
        lines.push(`  ${cType(cap.type)} ${cap.name};`);
      }
      lines.push(`} ${fn.closureEnvStruct};`);
      lines.push(`${emitFnSignature(fn)};`);
      lines.push(
        `static inline dk_closure_t dk_make_${fn.closureEnvStruct}(${fn.closureEnvStruct} init) {`,
        `  ${fn.closureEnvStruct}* p = (${fn.closureEnvStruct}*)malloc(sizeof(${fn.closureEnvStruct}));`,
        '  *p = init;',
        `  dk_closure_t c = { (void*)&${fn.cName}, (void*)p };`,
        '  return c;',
        '}',
        '',
      );
    }
  }

  // Globals
  for (const g of program.globals) {
    lines.push(`static ${cType(g.type)} ${g.cName};`);
  }
  if (program.globals.length > 0) lines.push('');

  // Forward declarations
  for (const fn of program.functions) {
    lines.push(`${emitFnSignature(fn)};`);
    if (fn.closureEnvStruct === null && !fn.cName.startsWith('dk_closure_fn_')) {
      const thunkParams = ['void* __dk_env', ...fn.params.map((p) => `${cType(p.type)} ${p.name}`)].join(', ');
      lines.push(`static ${cType(fn.returnType)} dk_thunk_${fn.cName}(${thunkParams});`);
    }
  }
  if (program.functions.length > 0) lines.push('');

  // Function definitions (+ closure-ABI thunks for passing top-level/@kernel fns as values)
  for (const fn of program.functions) {
    lines.push(`${emitFnSignature(fn)} {`);
    if (fn.closureEnvStruct && fn.closureCaptures.length > 0) {
      lines.push(`  const ${fn.closureEnvStruct}* __env = (const ${fn.closureEnvStruct}*)__dk_env;`);
      for (const cap of fn.closureCaptures) {
        lines.push(`  ${cType(cap.type)} ${cap.name} = __env->${cap.name};`);
      }
    } else if (fn.cName.startsWith('dk_closure_fn_')) {
      lines.push('  (void)__dk_env;');
    }
    lines.push(...emitStmts(fn.body, '  '));
    lines.push('}', '');
    if (fn.closureEnvStruct === null && !fn.cName.startsWith('dk_closure_fn_')) {
      const thunkParams = ['void* __dk_env', ...fn.params.map((p) => `${cType(p.type)} ${p.name}`)].join(', ');
      const callArgs = fn.params.map((p) => p.name).join(', ');
      const retKw = fn.returnType.kind === 'Unit' ? '' : 'return ';
      lines.push(
        `static ${cType(fn.returnType)} dk_thunk_${fn.cName}(${thunkParams}) {`,
        '  (void)__dk_env;',
        `  ${retKw}${fn.cName}(${callArgs});`,
        '}',
        '',
      );
    }
  }

  // Global initializer helper
  lines.push('static void dk_init_globals(void) {');
  for (const g of program.globals) {
    lines.push(`  ${g.cName} = ${emitExpr(g.init)};`);
  }
  lines.push('}', '');

  if (options.emitMain) {
    lines.push('int main(int argc, char** argv) {');
    lines.push('  dk_set_args(argc, argv);');
    lines.push('  dk_init_globals();');
    lines.push(...emitStmts(program.mainBody, '  '));
    lines.push('  return 0;');
    lines.push('}', '');
  }

  return lines.join('\n');
}
