import { M20_BUILTIN_OP_NAMES } from './sysIoTyping.ts';
import type { SourceSpan, TypeExpr } from '../ast/index.ts';
import type { SymbolId } from './SymbolId.ts';

export function symbolKey(sym: SymbolId): string {
  return `${sym.module}#${sym.id}`;
}

export function sameSymbol(a: SymbolId, b: SymbolId): boolean {
  return a.module === b.module && a.id === b.id;
}

// ============================================================================
// Signature Key Helper (for [DECL-SCOPE-001] overload vs duplicate check)
// ============================================================================

export function formatTypeKey(ty: TypeExpr): string {
  switch (ty.kind) {
    case 'UnitType':
      return '()';
    case 'NamedType': {
      const base = ty.name.join('.');
      if (ty.typeArgs.length === 0) return base;
      const args = ty.typeArgs
        .map((a) => `${a.variance ? `${a.variance}:` : ''}${formatTypeKey(a.type)}`)
        .join(',');
      return `${base}<${args}>`;
    }
    case 'ProductType':
      return `(${ty.fields.map(formatTypeKey).join(' . ')})`;
    case 'SumType':
      return `(${ty.variants.map(formatTypeKey).join(' + ')})`;
    case 'FunctionType': {
      const ps = ty.params.map((p) => formatTypeKey(p.type)).join(',');
      return `(${ps})->${formatTypeKey(ty.returnType)}`;
    }
  }
}

export function functionParamSignatureKey(ty: TypeExpr | null): string | null {
  if (!ty || ty.kind !== 'FunctionType') return null;
  return `(${ty.params.map((p) => formatTypeKey(p.type)).join(',')})`;
}

// ============================================================================
// Symbol Table & Prelude
// ============================================================================

export const BUILTIN_SPAN: SourceSpan = { line: 0, col: 0, endLine: 0, endCol: 0, file: '<prelude>' };

export const CORE_BUILTIN_TYPES: readonly string[] = [
  'Any',
  'Nothing',
  'Unit',
  'Bool',
  'Char',
  'String',
  'Nat',
  'Int',
  'Int32',
  'Int64',
  'UInt32',
  'UInt64',
  'Rational',
  'Real',
  'Float32',
  'Float64',
  'Tuple',
  'List',
  'Option',
  'Result',
  'Throwable',
  'Prop',
  'Type',
  'Level',
  'Expr',
  'Task',
  'TaskScope',
  'Atomic',
  'Mutex',
  'Channel',
  'CancellationError',
  'ScopeClosedError',
  'LockError',
  'ChannelClosedError',
  'RuntimeError',
  'Sendable',
  'Sync',
  'EqDec',
  'Liftable',
  'NotationInfo',
  'NotationDetail',
];

export const CORE_CALLABLE_BUILTIN_TYPES: ReadonlySet<string> = new Set([
  'CancellationError',
  'ScopeClosedError',
  'LockError',
  'ChannelClosedError',
  'RuntimeError',
]);

export const CORE_BUILTIN_OPS: readonly string[] = [
  'unary-',
  '!',
  '*',
  '/',
  '%',
  '+',
  '-',
  '<',
  '<=',
  '>',
  '>=',
  '==',
  '!=',
  'lift',
  'taskScope',
  'checkCancelled',
  'atomic',
  'mutex',
  'channel',
  'Some',
  'None',
  'println',
  ...M20_BUILTIN_OP_NAMES,
];
