import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { M20_BUILTIN_SIGNATURES } from '../semantics/sysIoTyping.ts';
import type { DkIrExpr, DkIrFunction, DkIrProgram, DkIrStmt, DkIrType } from './DkIr.ts';

function isKernelScalarType(t: DkIrType): boolean {
  return t.kind === 'I64' || t.kind === 'F64' || t.kind === 'Bool' || t.kind === 'Unit';
}

function verifyKernelExpr(fn: DkIrFunction, expr: DkIrExpr): void {
  if (!isKernelScalarType(expr.type)) {
    throw new DeduktDiagnosticError(
      'E7001',
      fn.span,
      `[HPC-GPU-001] @kernel function '${fn.name}' cannot use non-scalar heap type '${expr.type.kind}'`,
    );
  }
  switch (expr.kind) {
    case 'Unary':
      verifyKernelExpr(fn, expr.operand);
      return;
    case 'Binary':
      verifyKernelExpr(fn, expr.left);
      verifyKernelExpr(fn, expr.right);
      return;
    case 'IfExpr':
      verifyKernelExpr(fn, expr.cond);
      verifyKernelExpr(fn, expr.thenExpr);
      verifyKernelExpr(fn, expr.elseExpr);
      return;
    case 'Call': {
      if (expr.isBuiltin) {
        const sig = M20_BUILTIN_SIGNATURES[expr.callee];
        if (expr.callee === 'println' || (sig && sig.impure) || expr.callee.startsWith('str') || expr.callee.startsWith('io')) {
          throw new DeduktDiagnosticError(
            'E7001',
            expr.span,
            `[HPC-GPU-001] @kernel function '${fn.name}' cannot invoke host I/O or allocating builtin '${expr.callee}'`,
          );
        }
      }
      for (const a of expr.args) verifyKernelExpr(fn, a);
      return;
    }
    default:
      return;
  }
}

function verifyKernelStmt(fn: DkIrFunction, stmt: DkIrStmt): void {
  switch (stmt.kind) {
    case 'Let':
      if (!isKernelScalarType(stmt.type)) {
        throw new DeduktDiagnosticError(
          'E7001',
          fn.span,
          `[HPC-GPU-001] @kernel function '${fn.name}' local '${stmt.name}' has non-scalar type '${stmt.type.kind}'`,
        );
      }
      verifyKernelExpr(fn, stmt.init);
      return;
    case 'Assign':
      verifyKernelExpr(fn, stmt.value);
      return;
    case 'ExprStmt':
      verifyKernelExpr(fn, stmt.expr);
      return;
    case 'Return':
      if (stmt.value) verifyKernelExpr(fn, stmt.value);
      return;
    case 'If':
      verifyKernelExpr(fn, stmt.cond);
      for (const s of stmt.thenBody) verifyKernelStmt(fn, s);
      for (const s of stmt.elseBody) verifyKernelStmt(fn, s);
      return;
    case 'While':
      verifyKernelExpr(fn, stmt.cond);
      for (const s of stmt.body) verifyKernelStmt(fn, s);
      return;
  }
}

/**
 * Verifies DK-IR invariants before backend code generation:
 * - Unique C symbol names and `@export` symbol names
 * - `[HPC-GPU-001]` strict scalar/pure subset enforcement for `@kernel` functions
 */
export function verifyIr(program: DkIrProgram): void {
  const seenExports = new Set<string>();
  for (const fn of program.functions) {
    if (fn.isExport) {
      const sym = fn.exportSymbol ?? fn.name;
      if (seenExports.has(sym)) {
        throw new DeduktDiagnosticError(
          'E3001',
          fn.span,
          `duplicate @export symbol '${sym}' in native compilation unit`,
        );
      }
      seenExports.add(sym);
    }
    if (fn.isKernel) {
      for (const p of fn.params) {
        if (!isKernelScalarType(p.type)) {
          throw new DeduktDiagnosticError(
            'E7001',
            fn.span,
            `[HPC-GPU-001] @kernel parameter '${p.name}' of '${fn.name}' must be a fixed-width scalar (got '${p.type.kind}')`,
          );
        }
      }
      if (!isKernelScalarType(fn.returnType)) {
        throw new DeduktDiagnosticError(
          'E7001',
          fn.span,
          `[HPC-GPU-001] @kernel return type of '${fn.name}' must be a fixed-width scalar (got '${fn.returnType.kind}')`,
        );
      }
      for (const st of fn.body) verifyKernelStmt(fn, st);
    }
  }
}
