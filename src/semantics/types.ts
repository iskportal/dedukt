import type { Effect } from '../ast/index.ts';
import { sameSymbol, SymbolTable } from './index.ts';
import type { PrimTypeName } from './PrimTypeName.ts';
import type { PrimType } from './PrimType.ts';
import type { TupleType } from './TupleType.ts';
import type { ListType } from './ListType.ts';
import type { FuncType } from './FuncType.ts';
import type { ContextRecordType } from './ContextRecordType.ts';
import type { SealedSumType } from './SealedSumType.ts';
import type { TypeVarType } from './TypeVarType.ts';
import type { AppType } from './AppType.ts';
import type { ExprType } from './ExprType.ts';
import type { Type } from './Type.ts';
import type { ExactRational } from './ExactRational.ts';

export function makeExprType(inner: Type): ExprType {
  return { kind: 'Expr', inner };
}

/**
 * O3 ([KERN-QUOTE-002]): Types that admit explicit value-to-syntax lifting
 * via `lift{x} : Expr<T>`. Functions, opaque `Expr<T>`, `Any`, `Throwable`,
 * and mutable contexts are NOT liftable.
 */
export function isLiftableType(t: Type): boolean {
  switch (t.kind) {
    case 'Prim':
      return t.name !== 'Any' && t.name !== 'Nothing' && t.name !== 'Throwable';
    case 'Tuple':
      return t.elements.every(isLiftableType);
    case 'List':
      return isLiftableType(t.element);
    case 'Context':
      return t.fields.every((f) => !f.isMut && isLiftableType(f.type));
    case 'Func':
    case 'Expr':
    case 'Sealed':
    case 'TypeVar':
    case 'App':
      return false;
  }
}

// ============================================================================
// Singleton Primitive Types
// ============================================================================

export const T_ANY: PrimType = { kind: 'Prim', name: 'Any' };

export const T_NOTHING: PrimType = { kind: 'Prim', name: 'Nothing' };

export const T_UNIT: PrimType = { kind: 'Prim', name: 'Unit' };

export const T_BOOL: PrimType = { kind: 'Prim', name: 'Bool' };

export const T_CHAR: PrimType = { kind: 'Prim', name: 'Char' };

export const T_STRING: PrimType = { kind: 'Prim', name: 'String' };

export const T_NAT: PrimType = { kind: 'Prim', name: 'Nat' };

export const T_INT: PrimType = { kind: 'Prim', name: 'Int' };

export const T_INT32: PrimType = { kind: 'Prim', name: 'Int32' };

export const T_INT64: PrimType = { kind: 'Prim', name: 'Int64' };

export const T_UINT32: PrimType = { kind: 'Prim', name: 'UInt32' };

export const T_UINT64: PrimType = { kind: 'Prim', name: 'UInt64' };

export const T_RATIONAL: PrimType = { kind: 'Prim', name: 'Rational' };

export const T_REAL: PrimType = { kind: 'Prim', name: 'Real' };

export const T_FLOAT32: PrimType = { kind: 'Prim', name: 'Float32' };

export const T_FLOAT64: PrimType = { kind: 'Prim', name: 'Float64' };

export const T_THROWABLE: PrimType = { kind: 'Prim', name: 'Throwable' };

export const PRIM_TYPES: Readonly<Record<PrimTypeName, PrimType>> = {
  Any: T_ANY,
  Nothing: T_NOTHING,
  Unit: T_UNIT,
  Bool: T_BOOL,
  Char: T_CHAR,
  String: T_STRING,
  Nat: T_NAT,
  Int: T_INT,
  Int32: T_INT32,
  Int64: T_INT64,
  UInt32: T_UINT32,
  UInt64: T_UINT64,
  Rational: T_RATIONAL,
  Real: T_REAL,
  Float32: T_FLOAT32,
  Float64: T_FLOAT64,
  Throwable: T_THROWABLE,
};

export const EMPTY_EFFECTS: ReadonlySet<Effect> = new Set();

export const BUILTIN_THROWABLE_SUBTYPES: ReadonlySet<string> = new Set([
  'CancellationError',
  'ScopeClosedError',
  'LockError',
  'ChannelClosedError',
  'RuntimeError',
]);

export function isNumericType(t: Type): boolean {
  if (t.kind !== 'Prim') return false;
  switch (t.name) {
    case 'Nat':
    case 'Int':
    case 'Int32':
    case 'Int64':
    case 'UInt32':
    case 'UInt64':
    case 'Rational':
    case 'Real':
    case 'Float32':
    case 'Float64':
      return true;
    default:
      return false;
  }
}

export function isSignedNumericType(t: Type): boolean {
  if (t.kind !== 'Prim') return false;
  switch (t.name) {
    case 'Int':
    case 'Int32':
    case 'Int64':
    case 'Rational':
    case 'Real':
    case 'Float32':
    case 'Float64':
      return true;
    default:
      return false;
  }
}

export function isFloatType(t: Type): boolean {
  return t.kind === 'Prim' && (t.name === 'Float32' || t.name === 'Float64');
}

export function isExactRealOrRational(t: Type): boolean {
  return t.kind === 'Prim' && (t.name === 'Real' || t.name === 'Rational');
}

/** [NUM-REAL-001]: Implicit mixing between Real and Float32/Float64 is E4040. */
export function isRealFloatMixing(a: Type, b: Type): boolean {
  return (
    (a.kind === 'Prim' && a.name === 'Real' && isFloatType(b)) ||
    (b.kind === 'Prim' && b.name === 'Real' && isFloatType(a))
  );
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

/**
 * [TYPE-LIT-002]: Converts an unsuffixed decimal lexeme (e.g. "0.1", "1000.25e-2")
 * directly into an exact reduced rational num/den in BigInt without Float64 rounding.
 */
export function parseExactDecimalToRational(lexeme: string): ExactRational {
  const m = lexeme.match(/^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/);
  if (!m) {
    throw new Error(`Invalid decimal lexeme: ${lexeme}`);
  }
  const sign = m[1] === '-' ? -1n : 1n;
  const intPart = m[2];
  const fracPart = m[3] ?? '';
  const expPart = m[4] ? parseInt(m[4], 10) : 0;

  const digits = BigInt(intPart + fracPart);
  const scale = expPart - fracPart.length;

  let num: bigint;
  let den: bigint;
  if (scale >= 0) {
    num = sign * digits * 10n ** BigInt(scale);
    den = 1n;
  } else {
    num = sign * digits;
    den = 10n ** BigInt(-scale);
  }
  const g = gcdBigInt(num, den);
  return { num: num / g, den: den / g };
}

const INT32_MIN = -(2n ** 31n);

const INT32_MAX = 2n ** 31n - 1n;

const INT64_MIN = -(2n ** 63n);

const INT64_MAX = 2n ** 63n - 1n;

const UINT32_MAX = 2n ** 32n - 1n;

const UINT64_MAX = 2n ** 64n - 1n;

/** [TYPE-LIT-001] & [LEX-NUM-004]: Checks whether `value` fits in `target`. */
export function intFitsInType(value: bigint, target: PrimTypeName): boolean {
  switch (target) {
    case 'Nat':
      return value >= 0n;
    case 'Int':
    case 'Rational':
    case 'Real':
    case 'Float32':
    case 'Float64':
      return true;
    case 'Int32':
      return value >= INT32_MIN && value <= INT32_MAX;
    case 'Int64':
      return value >= INT64_MIN && value <= INT64_MAX;
    case 'UInt32':
      return value >= 0n && value <= UINT32_MAX;
    case 'UInt64':
      return value >= 0n && value <= UINT64_MAX;
    default:
      return false;
  }
}

// ============================================================================
// Type Equality, Subtyping (O15 / [IND-VAR-007]), & Formatting
// ============================================================================

export function equalType(a: Type, b: Type): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'Prim':
      return a.name === (b as PrimType).name;
    case 'Tuple': {
      const bt = b as TupleType;
      return (
        a.elements.length === bt.elements.length &&
        a.elements.every((el, i) => equalType(el, bt.elements[i]))
      );
    }
    case 'List':
      return equalType(a.element, (b as ListType).element);
    case 'Func': {
      const bf = b as FuncType;
      if (a.params.length !== bf.params.length) return false;
      if (a.effects.size !== bf.effects.size) return false;
      for (const eff of a.effects) {
        if (!bf.effects.has(eff)) return false;
      }
      return (
        a.params.every((p, i) => equalType(p.type, bf.params[i].type)) &&
        equalType(a.ret, bf.ret)
      );
    }
    case 'Context': {
      const bc = b as ContextRecordType;
      return (
        sameSymbol(a.sym, bc.sym) &&
        a.typeArgs.length === bc.typeArgs.length &&
        a.typeArgs.every((t, i) => equalType(t, bc.typeArgs[i]))
      );
    }
    case 'Sealed': {
      const bs = b as SealedSumType;
      return (
        sameSymbol(a.sym, bs.sym) &&
        a.typeArgs.length === bs.typeArgs.length &&
        a.typeArgs.every((t, i) => equalType(t, bs.typeArgs[i]))
      );
    }
    case 'TypeVar':
      return sameSymbol(a.sym, (b as TypeVarType).sym);
    case 'App': {
      const ba = b as AppType;
      return (
        sameSymbol(a.sym, ba.sym) &&
        a.typeArgs.length === ba.typeArgs.length &&
        a.typeArgs.every((t, i) => equalType(t, ba.typeArgs[i]))
      );
    }
    case 'Expr':
      return equalType(a.inner, (b as ExprType).inner);
  }
}

export function isEffectSubset(
  sub: ReadonlySet<Effect>,
  sup: ReadonlySet<Effect>,
): boolean {
  for (const eff of sub) {
    if (!sup.has(eff)) return false;
  }
  return true;
}

/**
 * Checks whether `sub <: sup`.
 *
 * CRITICAL (O15 / [IND-VAR-007]):
 * Variant-to-sealed subtyping (`Vi <: S`) is ONLY permitted at top level
 * (`allowTopLevelVariantInjection = true`), where the type checker materializes
 * an explicit `InjectExpr`. Inside type constructors (`List<Circle> <: List<Shape>`,
 * `Tuple<...>`, function params/returns), `allowTopLevelVariantInjection` is
 * strictly `false`, forbidding variance-lifted coercion in v1.0.
 */
export function isSubtype(
  sub: Type,
  sup: Type,
  symbols: SymbolTable,
  allowTopLevelVariantInjection = true,
): boolean {
  if (equalType(sub, sup)) return true;
  if (sub.kind === 'Prim' && sub.name === 'Nothing') return true;
  if (sup.kind === 'Prim' && sup.name === 'Any') return true;
  if (
    sup.kind === 'Prim' &&
    sup.name === 'Throwable' &&
    sub.kind === 'App' &&
    BUILTIN_THROWABLE_SUBTYPES.has(sub.name)
  ) {
    return true;
  }
  if (
    sub.kind === 'App' &&
    sup.kind === 'App' &&
    sub.name === 'Option' &&
    sup.name === 'Option' &&
    sub.typeArgs.length === 1 &&
    sup.typeArgs.length === 1 &&
    isSubtype(sub.typeArgs[0], sup.typeArgs[0], symbols, false)
  ) {
    return true;
  }

  // [IND-VAR-003] & O15 [IND-VAR-007]: Top-level Vi <: S only!
  if (
    allowTopLevelVariantInjection &&
    (sub.kind === 'Context' || sub.kind === 'Sealed') &&
    sup.kind === 'Sealed' &&
    symbols.getInjection(sub.sym, sup.sym) !== undefined
  ) {
    return true;
  }

  // Tuple covariance (without variant-lifted injection)
  if (sub.kind === 'Tuple' && sup.kind === 'Tuple') {
    if (sub.elements.length !== sup.elements.length) return false;
    return sub.elements.every((el, i) =>
      isSubtype(el, sup.elements[i], symbols, false),
    );
  }

  // List<A> <: List<B> requires A <: B WITHOUT sealed-variant injection (O15)
  if (sub.kind === 'List' && sup.kind === 'List') {
    return isSubtype(sub.element, sup.element, symbols, false);
  }

  // Function subtyping: contravariant params, covariant return, subset effects (no variant lifting)
  if (sub.kind === 'Func' && sup.kind === 'Func') {
    if (sub.params.length !== sup.params.length) return false;
    if (!isEffectSubset(sub.effects, sup.effects)) return false;
    for (let i = 0; i < sub.params.length; i++) {
      if (!isSubtype(sup.params[i].type, sub.params[i].type, symbols, false)) {
        return false;
      }
    }
    return isSubtype(sub.ret, sup.ret, symbols, false);
  }

  return false;
}

export function formatType(t: Type): string {
  switch (t.kind) {
    case 'Prim':
      return t.name;
    case 'Tuple':
      return t.elements.length === 0
        ? 'Tuple<>'
        : `(${t.elements.map(formatType).join(' . ')})`;
    case 'List':
      return `List<${formatType(t.element)}>`;
    case 'Func': {
      const ps = t.params
        .map((p) => (p.name ? `${p.name} : ${formatType(p.type)}` : formatType(p.type)))
        .join(', ');
      const eff = t.effects.size > 0 ? ` ! {${[...t.effects].join(', ')}}` : '';
      return `(${ps}) -> ${formatType(t.ret)}${eff}`;
    }
    case 'Context':
    case 'Sealed':
    case 'App':
      return t.typeArgs.length === 0
        ? t.name
        : `${t.name}<${t.typeArgs.map(formatType).join(', ')}>`;
    case 'TypeVar':
      return t.name;
    case 'Expr':
      return `Expr<${formatType(t.inner)}>`;
  }
}
