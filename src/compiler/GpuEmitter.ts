import type { DkIrExpr, DkIrFunction, DkIrProgram, DkIrStmt, DkIrType } from './DkIr.ts';

export type GpuTarget = 'cuda' | 'glsl';

function gpuScalarType(t: DkIrType, target: GpuTarget): string {
  if (target === 'cuda') {
    switch (t.kind) {
      case 'I64':
        return 'long long';
      case 'F64':
        return 'double';
      case 'Bool':
        return 'bool';
      default:
        return 'void';
    }
  }
  // Vulkan GLSL 450
  switch (t.kind) {
    case 'I64':
      return 'int';
    case 'F64':
      return 'double';
    case 'Bool':
      return 'bool';
    default:
      return 'void';
  }
}

function emitGpuExpr(e: DkIrExpr, target: GpuTarget): string {
  switch (e.kind) {
    case 'IntLit':
      return target === 'cuda' ? `${e.value.toString()}LL` : e.value.toString();
    case 'FloatLit':
      return Number.isInteger(e.value) ? `${e.value}.0` : String(e.value);
    case 'BoolLit':
      return e.value ? 'true' : 'false';
    case 'Var':
      return e.name;
    case 'Unary':
      return `(${e.op}${emitGpuExpr(e.operand, target)})`;
    case 'Binary':
      return `(${emitGpuExpr(e.left, target)} ${e.op} ${emitGpuExpr(e.right, target)})`;
    case 'IfExpr':
      return `(${emitGpuExpr(e.cond, target)} ? ${emitGpuExpr(e.thenExpr, target)} : ${emitGpuExpr(e.elseExpr, target)})`;
    case 'Call':
      return `${e.callee}(${e.args.map((a) => emitGpuExpr(a, target)).join(', ')})`;
    default:
      return '0';
  }
}

function emitGpuStmts(stmts: readonly DkIrStmt[], target: GpuTarget, indent: string): string[] {
  const out: string[] = [];
  for (const s of stmts) {
    switch (s.kind) {
      case 'Let':
        out.push(`${indent}${gpuScalarType(s.type, target)} ${s.name} = ${emitGpuExpr(s.init, target)};`);
        break;
      case 'Assign':
        out.push(`${indent}${s.name} = ${emitGpuExpr(s.value, target)};`);
        break;
      case 'ExprStmt':
        out.push(`${indent}${emitGpuExpr(s.expr, target)};`);
        break;
      case 'Return':
        out.push(s.value ? `${indent}return ${emitGpuExpr(s.value, target)};` : `${indent}return;`);
        break;
      case 'If':
        out.push(`${indent}if (${emitGpuExpr(s.cond, target)}) {`);
        out.push(...emitGpuStmts(s.thenBody, target, indent + '  '));
        if (s.elseBody.length > 0) {
          out.push(`${indent}} else {`);
          out.push(...emitGpuStmts(s.elseBody, target, indent + '  '));
        }
        out.push(`${indent}}`);
        break;
      case 'While':
        out.push(`${indent}while (${emitGpuExpr(s.cond, target)}) {`);
        out.push(...emitGpuStmts(s.body, target, indent + '  '));
        out.push(`${indent}}`);
        break;
    }
  }
  return out;
}

function emitCudaKernel(fn: DkIrFunction): string {
  const retTy = gpuScalarType(fn.returnType, 'cuda');
  const devParams = fn.params.map((p) => `${gpuScalarType(p.type, 'cuda')} ${p.name}`).join(', ');
  const lines: string[] = [
    `__device__ ${retTy} ${fn.name}_device(${devParams}) {`,
    ...emitGpuStmts(fn.body, 'cuda', '  '),
    '}',
    '',
  ];
  // Emit a 1D data-parallel grid wrapper for batched invocation over global device buffers
  const bufParams = fn.params.map((p) => `const ${gpuScalarType(p.type, 'cuda')}* ${p.name}_buf`);
  const callArgs = fn.params.map((p) => `${p.name}_buf[idx]`).join(', ');
  lines.push(
    `extern "C" __global__ void ${fn.name}_kernel(long long n, ${bufParams.length > 0 ? bufParams.join(', ') + ', ' : ''}${retTy}* out_buf) {`,
    '  long long idx = (long long)blockIdx.x * blockDim.x + threadIdx.x;',
    '  if (idx < n) {',
    `    out_buf[idx] = ${fn.name}_device(${callArgs});`,
    '  }',
    '}',
  );
  return lines.join('\n');
}

function emitGlslKernel(fn: DkIrFunction): string {
  const retTy = gpuScalarType(fn.returnType, 'glsl');
  const devParams = fn.params.map((p) => `${gpuScalarType(p.type, 'glsl')} ${p.name}`).join(', ');
  const lines: string[] = [
    '#version 450',
    '#extension GL_ARB_gpu_shader_fp64 : enable',
    'layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;',
    '',
  ];
  fn.params.forEach((p, idx) => {
    lines.push(
      `layout(std430, binding = ${idx}) readonly buffer In_${p.name} { ${gpuScalarType(p.type, 'glsl')} data[]; } buf_${p.name};`,
    );
  });
  lines.push(
    `layout(std430, binding = ${fn.params.length}) writeonly buffer Out_result { ${retTy} data[]; } buf_out;`,
    'layout(push_constant) uniform PushConstants { uint n; } pc;',
    '',
    `${retTy} ${fn.name}_device(${devParams}) {`,
    ...emitGpuStmts(fn.body, 'glsl', '  '),
    '}',
    '',
    'void main() {',
    '  uint idx = gl_GlobalInvocationID.x;',
    '  if (idx < pc.n) {',
    `    buf_out.data[idx] = ${fn.name}_device(${fn.params.map((p) => `buf_${p.name}.data[idx]`).join(', ')});`,
    '  }',
    '}',
  );
  return lines.join('\n');
}

/**
 * Emits GPU compute kernels (CUDA `.cu` or Vulkan GLSL 450 `.comp`)
 * for all `@kernel` functions in `program`.
 */
export function emitGpuKernels(program: DkIrProgram, target: GpuTarget): string {
  const kernels = program.functions.filter((f) => f.isKernel);
  const header =
    target === 'cuda'
      ? `/* DeduKt GPU Compute Kernels (CUDA C) — ${program.entryModule} */\n#include <stdint.h>\n\n`
      : `/* DeduKt GPU Compute Kernels (Vulkan GLSL 450) — ${program.entryModule} */\n\n`;
  if (kernels.length === 0) {
    return `${header}/* No @kernel functions declared. */\n`;
  }
  return (
    header +
    kernels
      .map((fn) => (target === 'cuda' ? emitCudaKernel(fn) : emitGlslKernel(fn)))
      .join('\n\n') +
    '\n'
  );
}
