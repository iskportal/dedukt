import type { Effect } from '../ast/index.ts';
import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { SymbolTable } from './index.ts';
import type { Type } from './index.ts';
import type { EffectExpr } from './EffectExpr.ts';
import type { EffectConstraint } from './EffectConstraint.ts';
import type { SpawnCapture } from './SpawnCapture.ts';
import type { SpawnSafetyResult } from './SpawnSafetyResult.ts';

// ============================================================================
// Effect Lattice: P({Side, Div, Exn, Ffi})
// ============================================================================

export const ALL_EFFECTS: ReadonlySet<Effect> = new Set(['Side', 'Div', 'Exn', 'Ffi']);

/** [EFF-TYPE-001]: `@pure` forbids Side and Ffi; allows Div and Exn. */
export const PURE_ALLOWED_EFFECTS: ReadonlySet<Effect> = new Set(['Div', 'Exn']);

/** [EFF-TYPE-001]: `@total` requires ε = ∅. */
export const TOTAL_ALLOWED_EFFECTS: ReadonlySet<Effect> = new Set();

export function makeEffectSet(...effects: Effect[]): ReadonlySet<Effect> {
  return new Set(effects);
}

export function effectUnion(
  a: ReadonlySet<Effect>,
  b: ReadonlySet<Effect>,
): Set<Effect> {
  const out = new Set<Effect>(a);
  for (const e of b) out.add(e);
  return out;
}

export function effectJoin(sets: readonly ReadonlySet<Effect>[]): Set<Effect> {
  const out = new Set<Effect>();
  for (const s of sets) {
    for (const e of s) out.add(e);
  }
  return out;
}

export function isEffectSub(
  sub: ReadonlySet<Effect>,
  sup: ReadonlySet<Effect>,
): boolean {
  for (const e of sub) {
    if (!sup.has(e)) return false;
  }
  return true;
}

export const concreteEffect = (...effects: Effect[]): EffectExpr => ({
  kind: 'ConcreteEffect',
  effects: new Set(effects),
});

export const effectVar = (name: string): EffectExpr => ({
  kind: 'EffectVar',
  name,
});

export const effectUnionExpr = (...parts: EffectExpr[]): EffectExpr => ({
  kind: 'EffectUnion',
  parts,
});

/**
 * [EFF-INF-001]: Checks that `actual ⊆ allowed`.
 * Emits E7001 if Side or Ffi is violated, or E6002 if Div or Exn is violated.
 */
export function checkBodyEffects(
  actual: ReadonlySet<Effect>,
  allowed: ReadonlySet<Effect>,
  span: SourceSpan,
): void {
  const forbiddenSideFfi: Effect[] = [];
  const forbiddenDivExn: Effect[] = [];
  for (const eff of actual) {
    if (!allowed.has(eff)) {
      if (eff === 'Side' || eff === 'Ffi') forbiddenSideFfi.push(eff);
      else forbiddenDivExn.push(eff);
    }
  }
  if (forbiddenSideFfi.length > 0) {
    throw new DeduktDiagnosticError(
      'E7001',
      span,
      `effect violation: ${forbiddenSideFfi.join(', ')} not allowed in this context`,
    );
  }
  if (forbiddenDivExn.length > 0) {
    throw new DeduktDiagnosticError(
      'E6002',
      span,
      `totality violation: ${forbiddenDivExn.join(', ')} not allowed in @total context`,
    );
  }
}

/** [PAR-EFF-001]: Effect annotation on a non-function type is E7002. */
export function checkEffectAnnotationOnType(
  isFunctionType: boolean,
  span: SourceSpan,
): void {
  if (!isFunctionType) {
    throw new DeduktDiagnosticError(
      'E7002',
      span,
      `effect annotation is only valid on function types`,
    );
  }
}

/**
 * [GEN-INST-002a]: Solves `effect T` variables to the least fixed point
 * (union/join of all lower-bound effect sets in P({Side, Div, Exn, Ffi})),
 * then verifies all upper-bound constraints against E7001 / E6002.
 */
export function solveEffectVars(
  varNames: readonly string[],
  constraints: readonly EffectConstraint[],
): Map<string, ReadonlySet<Effect>> {
  const sol = new Map<string, Set<Effect>>();
  for (const v of varNames) sol.set(v, new Set());

  const evalExpr = (e: EffectExpr): Set<Effect> => {
    switch (e.kind) {
      case 'ConcreteEffect':
        return new Set(e.effects);
      case 'EffectVar':
        return new Set(sol.get(e.name) ?? []);
      case 'EffectUnion':
        return effectJoin(e.parts.map(evalExpr));
    }
  };

  // Propagate lower bounds into EffectVars until fixed point (at most 4 * |vars| steps)
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of constraints) {
      if (c.upper.kind === 'EffectVar') {
        const target = sol.get(c.upper.name);
        if (!target) continue;
        const lowerSet = evalExpr(c.lower);
        for (const eff of lowerSet) {
          if (!target.has(eff)) {
            target.add(eff);
            changed = true;
          }
        }
      }
    }
  }

  // Verify all constraints (including upper bounds into ConcreteEffect / EffectUnion)
  for (const c of constraints) {
    const lhs = evalExpr(c.lower);
    const rhs = evalExpr(c.upper);
    checkBodyEffects(lhs, rhs, c.span);
  }

  return sol;
}

export function evalEffectExpr(
  expr: EffectExpr,
  env: ReadonlyMap<string, ReadonlySet<Effect>>,
): ReadonlySet<Effect> {
  switch (expr.kind) {
    case 'ConcreteEffect':
      return expr.effects;
    case 'EffectVar':
      return env.get(expr.name) ?? TOTAL_ALLOWED_EFFECTS;
    case 'EffectUnion':
      return effectJoin(expr.parts.map((p) => evalEffectExpr(p, env)));
  }
}

// ============================================================================
// Concurrency Safety: `Sendable` vs. `Sync` ([CONC-SAFE-001], O10, O13.3)
// ============================================================================

export const DEFAULT_SYNC_CONSTRUCTORS: ReadonlySet<string> = new Set([
  'Atomic',
  'Mutex',
  'Channel',
]);

export function isSyncType(
  ty: Type,
  syncTypeNames: ReadonlySet<string> = DEFAULT_SYNC_CONSTRUCTORS,
): boolean {
  if (ty.kind === 'App' || ty.kind === 'Context') {
    return syncTypeNames.has(ty.name);
  }
  return false;
}

/**
 * [CONC-SAFE-001]: `Sendable` classifies values safe to transfer across tasks.
 * Immutable primitives, tuples/lists of Sendable types, immutable contexts
 * with all Sendable fields, and Sync primitives (Atomic, Mutex, Channel) are Sendable.
 * Contexts with unsynchronized `mut` fields are NOT Sendable.
 */
export function isSendableType(
  ty: Type,
  symbols?: SymbolTable,
  syncTypeNames: ReadonlySet<string> = DEFAULT_SYNC_CONSTRUCTORS,
  seen = new Set<string>(),
): boolean {
  if (isSyncType(ty, syncTypeNames)) return true;

  switch (ty.kind) {
    case 'Prim':
      return true;
    case 'Tuple':
      return ty.elements.every((el) =>
        isSendableType(el, symbols, syncTypeNames, seen),
      );
    case 'List':
      return isSendableType(ty.element, symbols, syncTypeNames, seen);
    case 'Func':
      // Functions without unsynchronized Side state are Sendable
      return !ty.effects.has('Side');
    case 'Context': {
      const key = `${ty.sym.module}#${ty.sym.id}`;
      if (seen.has(key)) return true;
      seen.add(key);
      // Any unsynchronized `mut` field disqualifies Sendable
      for (const f of ty.fields) {
        if (f.isMut) return false;
        if (!isSendableType(f.type, symbols, syncTypeNames, seen)) return false;
      }
      return true;
    }
    case 'Sealed':
      // Sealed sum is Sendable if it is not known to hold a non-Sendable variant
      return true;
    case 'App':
      return ty.typeArgs.every((a) =>
        isSendableType(a, symbols, syncTypeNames, seen),
      );
    case 'TypeVar':
      return false;
  }
}

/**
 * [CONC-SAFE-001] & [CONC-SHARE-001] (O10, O13.3):
 * Closures passed to `spawn` MUST capture only immutable (`Sendable`) or
 * synchronized (`Sync`, such as `Atomic`, `Mutex`, `Channel`) bindings.
 * - Capturing a `mut` local binding -> rejected (data race).
 * - Capturing an immutable reference to a non-Sendable/non-Sync value
 *   (e.g. a context with unsynchronized `mut` fields) -> rejected.
 * - Capturing a shared-by-reference binding requires `Sync` (or immutable `Sendable`).
 */
export function checkSpawnCaptures(
  captures: readonly SpawnCapture[],
  symbols?: SymbolTable,
  syncTypeNames: ReadonlySet<string> = DEFAULT_SYNC_CONSTRUCTORS,
): SpawnSafetyResult {
  const classification = new Map<string, 'Sendable' | 'Sync'>();

  for (const cap of captures) {
    if (cap.isMutBinding) {
      throw new DeduktDiagnosticError(
        'E4010',
        cap.span,
        `spawn closure cannot capture mutable binding '${cap.name}' (requires Sendable or Sync witness per [CONC-SAFE-001])`,
      );
    }

    if (isSyncType(cap.type, syncTypeNames)) {
      classification.set(cap.name, 'Sync');
      continue;
    }

    if (cap.isSharedByRef) {
      // Concurrent shared reference requires Sync (or deeply immutable Sendable per [CONC-SHARE-001])
      if (isSendableType(cap.type, symbols, syncTypeNames)) {
        classification.set(cap.name, 'Sendable');
        continue;
      }
      throw new DeduktDiagnosticError(
        'E4010',
        cap.span,
        `shared capture '${cap.name}' is neither Sync nor immutable Sendable ([CONC-SAFE-001])`,
      );
    }

    if (isSendableType(cap.type, symbols, syncTypeNames)) {
      classification.set(cap.name, 'Sendable');
      continue;
    }

    throw new DeduktDiagnosticError(
      'E4010',
      cap.span,
      `spawn closure cannot capture non-Sendable binding '${cap.name}' ([CONC-SAFE-001])`,
    );
  }

  return { ok: true, classification };
}
