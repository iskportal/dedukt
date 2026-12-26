import type { Effect, Variance } from '../ast/index.ts';
import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { concreteEffect, effectVar, evalEffectExpr, solveEffectVars, type EffectConstraint } from './index.ts';
import { sameSymbol, type SymbolTable } from './index.ts';
import { T_ANY, T_NOTHING, equalType, formatType, isSubtype, type SealedSumType, type Type } from './index.ts';
import { substituteTypeVars } from './index.ts';
import type { GenericSignature } from './GenericSignature.ts';
import type { GenericCallArgument } from './GenericCallArgument.ts';
import type { InstantiationOptions } from './InstantiationOptions.ts';
import type { InstantiationResult } from './InstantiationResult.ts';
import type { ParamBounds } from './ParamBounds.ts';
import type { Polarity } from './Polarity.ts';
import type { VarianceFieldCheck } from './VarianceFieldCheck.ts';

export function instantiateGeneric(
  sig: GenericSignature,
  args: readonly GenericCallArgument[],
  options: InstantiationOptions,
): InstantiationResult {
  const typeParamNames = new Set(sig.typeParams.map((p) => p.name));
  const effectParamNames = sig.effectParams ?? [];
  const effectParamSet = new Set(effectParamNames);

  const bounds = new Map<string, ParamBounds>();
  for (const tp of sig.typeParams) {
    bounds.set(tp.name, {
      equalities: [],
      lower: [...(tp.lowerBounds ?? [])],
      upper: [...(tp.upperBounds ?? [])],
    });
  }

  const solvedTypes = new Map<string, Type>();
  const effectConstraints: EffectConstraint[] = [];

  // Step 1: Bind explicit type and effect arguments into θ
  if (options.explicitTypeArgs) {
    for (const [k, v] of options.explicitTypeArgs) {
      if (typeParamNames.has(k)) {
        solvedTypes.set(k, v);
        bounds.get(k)!.equalities.push(v);
      }
    }
  }
  if (options.explicitEffectArgs) {
    for (const [k, eff] of options.explicitEffectArgs) {
      if (effectParamSet.has(k)) {
        effectConstraints.push({
          lower: concreteEffect(...eff),
          upper: effectVar(k),
          span: options.span,
        });
      }
    }
  }

  // Step 2: Process arguments in textual order, postponing un-synthesizable
  // arguments and any argument whose dependent expected type references an
  // earlier postponed argument ([GEN-INST-001] Step 2, Audit Fix #7).
  const postponedIndices: number[] = [];
  const postponedParamNames = new Set<string>();

  for (let i = 0; i < Math.min(sig.params.length, args.length); i++) {
    const param = sig.params[i];
    const arg = args[i];

    const dependsOnPostponed =
      param.dependsOnParams?.some((dep) => postponedParamNames.has(dep)) ?? false;

    if (arg.synthesizedType === null || dependsOnPostponed) {
      postponedIndices.push(i);
      if (param.name) postponedParamNames.add(param.name);
      continue;
    }

    const instantiatedParamTy = substituteTypeVars(param.type, solvedTypes);
    collectTypeConstraints(
      arg.synthesizedType,
      instantiatedParamTy,
      typeParamNames,
      bounds,
      'covariant',
      options.symbols,
      arg.span,
    );

    if (param.effectExpr && arg.synthesizedEffects) {
      effectConstraints.push({
        lower: concreteEffect(...arg.synthesizedEffects),
        upper: param.effectExpr,
        span: arg.span,
      });
    } else if (
      param.effectExpr &&
      arg.synthesizedType.kind === 'Func'
    ) {
      effectConstraints.push({
        lower: concreteEffect(...arg.synthesizedType.effects),
        upper: param.effectExpr,
        span: arg.span,
      });
    }
  }

  // Step 3: Only for parameters still unconstrained from Steps 1-2, record Bθ <: E_opt.
  // An expected type NEVER overrides a solution already determined in Steps 1-2.
  if (options.expectedReturnType) {
    const unsolvedNames = new Set<string>();
    for (const tp of sig.typeParams) {
      const b = bounds.get(tp.name)!;
      const hasArgConstraint =
        b.equalities.length > 0 ||
        b.lower.length > (tp.lowerBounds?.length ?? 0) ||
        b.upper.length > (tp.upperBounds?.length ?? 0);
      if (!hasArgConstraint && !solvedTypes.has(tp.name)) {
        unsolvedNames.add(tp.name);
      }
    }
    if (unsolvedNames.size > 0) {
      collectTypeConstraints(
        substituteTypeVars(sig.returnType, solvedTypes),
        options.expectedReturnType,
        unsolvedNames,
        bounds,
        'covariant',
        options.symbols,
        options.span,
      );
    }
  }

  if (options.expectedReturnEffects && sig.returnEffects) {
    effectConstraints.push({
      lower: sig.returnEffects,
      upper: concreteEffect(...options.expectedReturnEffects),
      span: options.span,
    });
  }

  // Step 4: Solve all type constraints (principal solution per O12 / [GEN-INST-002])
  // and effect variables (join per [GEN-INST-002a]).
  for (const tp of sig.typeParams) {
    const b = bounds.get(tp.name)!;
    const sol = solveSingleTypeParam(
      tp.name,
      b,
      options.symbols,
      options.sealedSums ?? [],
      options.span,
    );
    solvedTypes.set(tp.name, sol);
  }

  const effectSolutions = solveEffectVars(effectParamNames, effectConstraints);

  // Check postponed arguments now that θ is solved
  const instantiatedParams = sig.params.map((p) =>
    substituteTypeVars(p.type, solvedTypes),
  );
  for (const idx of postponedIndices) {
    const arg = args[idx];
    const expectedParamTy = instantiatedParams[idx];
    if (arg.checkPostponed) {
      arg.checkPostponed(expectedParamTy);
    } else if (arg.synthesizedType !== null) {
      if (!isSubtype(arg.synthesizedType, expectedParamTy, options.symbols, true)) {
        throw new DeduktDiagnosticError(
          'E4002',
          arg.span,
          `postponed argument mismatch: got '${formatType(arg.synthesizedType)}', expected '${formatType(expectedParamTy)}'`,
        );
      }
    }
  }

  // Step 5: Compute instantiated return type & effects
  const instantiatedReturn = substituteTypeVars(sig.returnType, solvedTypes);
  const instantiatedEffects = sig.returnEffects
    ? evalEffectExpr(sig.returnEffects, effectSolutions)
    : new Set<Effect>();

  return {
    typeSolutions: solvedTypes,
    effectSolutions,
    instantiatedParams,
    instantiatedReturn,
    instantiatedEffects,
    postponedIndices,
  };
}

function collectTypeConstraints(
  sub: Type,
  sup: Type,
  solveVars: ReadonlySet<string>,
  bounds: Map<string, ParamBounds>,
  mode: 'covariant' | 'invariant',
  symbols: SymbolTable,
  span: SourceSpan,
): void {
  // Variable on right: sub <: ?T (lower bound on ?T, or equality if invariant)
  if (sup.kind === 'TypeVar' && solveVars.has(sup.name)) {
    const b = bounds.get(sup.name)!;
    if (mode === 'invariant') b.equalities.push(sub);
    else b.lower.push(sub);
    return;
  }

  // Variable on left: ?T <: sup (upper bound on ?T, or equality if invariant)
  if (sub.kind === 'TypeVar' && solveVars.has(sub.name)) {
    const b = bounds.get(sub.name)!;
    if (mode === 'invariant') b.equalities.push(sup);
    else b.upper.push(sup);
    return;
  }

  if (sub.kind === 'List' && sup.kind === 'List') {
    // List is invariant for sealed-variant lifting; collect equality on element
    collectTypeConstraints(
      sub.element,
      sup.element,
      solveVars,
      bounds,
      'invariant',
      symbols,
      span,
    );
    return;
  }

  if (sub.kind === 'Tuple' && sup.kind === 'Tuple') {
    if (sub.elements.length !== sup.elements.length) {
      throw new DeduktDiagnosticError(
        'E4061',
        span,
        `conflicting tuple arity in generic instantiation: ${sub.elements.length} vs ${sup.elements.length}`,
      );
    }
    for (let i = 0; i < sub.elements.length; i++) {
      collectTypeConstraints(
        sub.elements[i],
        sup.elements[i],
        solveVars,
        bounds,
        mode,
        symbols,
        span,
      );
    }
    return;
  }

  if (sub.kind === 'Func' && sup.kind === 'Func') {
    if (sub.params.length !== sup.params.length) {
      throw new DeduktDiagnosticError(
        'E4061',
        span,
        `conflicting function arity in generic instantiation`,
      );
    }
    for (let i = 0; i < sub.params.length; i++) {
      // Contravariant in parameters
      collectTypeConstraints(
        sup.params[i].type,
        sub.params[i].type,
        solveVars,
        bounds,
        mode,
        symbols,
        span,
      );
    }
    collectTypeConstraints(sub.ret, sup.ret, solveVars, bounds, mode, symbols, span);
    return;
  }

  if (
    (sub.kind === 'App' || sub.kind === 'Context' || sub.kind === 'Sealed') &&
    sub.kind === sup.kind &&
    sameSymbol(sub.sym, (sup as { sym: typeof sub.sym }).sym)
  ) {
    const supArgs = (sup as { typeArgs: readonly Type[] }).typeArgs;
    if (sub.typeArgs.length !== supArgs.length) {
      throw new DeduktDiagnosticError('E4061', span, `conflicting type argument count`);
    }
    for (let i = 0; i < sub.typeArgs.length; i++) {
      collectTypeConstraints(
        sub.typeArgs[i],
        supArgs[i],
        solveVars,
        bounds,
        'invariant',
        symbols,
        span,
      );
    }
    return;
  }

  // Concrete types with no type variables left: check compatibility
  if (mode === 'invariant') {
    if (!equalType(sub, sup)) {
      throw new DeduktDiagnosticError(
        'E4061',
        span,
        `conflicting invariant types '${formatType(sub)}' and '${formatType(sup)}'`,
      );
    }
  } else if (!isSubtype(sub, sup, symbols, true)) {
    throw new DeduktDiagnosticError(
      'E4061',
      span,
      `conflicting subtype constraint '${formatType(sub)}' <: '${formatType(sup)}'`,
    );
  }
}

function solveSingleTypeParam(
  name: string,
  b: ParamBounds,
  symbols: SymbolTable,
  sealedSums: readonly SealedSumType[],
  span: SourceSpan,
): Type {
  // 1. Equality constraints (invariant positions)
  if (b.equalities.length > 0) {
    const first = b.equalities[0];
    for (let i = 1; i < b.equalities.length; i++) {
      if (!equalType(first, b.equalities[i])) {
        throw new DeduktDiagnosticError(
          'E4061',
          span,
          `conflicting equality constraints for '${name}': '${formatType(first)}' vs '${formatType(b.equalities[i])}'`,
        );
      }
    }
    verifyBounds(name, first, b, symbols, span);
    return first;
  }

  // 2. No constraints at all -> E4060
  if (b.lower.length === 0 && b.upper.length === 0) {
    throw new DeduktDiagnosticError(
      'E4060',
      span,
      `cannot infer generic parameter '${name}': no determining constraint`,
    );
  }

  // 3. Principal solution: LUB(L) if L != ∅, else GLB(U) (O12 / [GEN-INST-002])
  let sol: Type;
  if (b.lower.length > 0) {
    sol = computePrincipalLUB(name, b.lower, symbols, sealedSums, span);
  } else {
    sol = computePrincipalGLB(name, b.upper, symbols, span);
  }

  verifyBounds(name, sol, b, symbols, span);
  return sol;
}

function computePrincipalLUB(
  name: string,
  lower: readonly Type[],
  symbols: SymbolTable,
  sealedSums: readonly SealedSumType[],
  span: SourceSpan,
): Type {
  const unique = dedupTypes(lower);
  // If one element in L is a supertype of all others in L, it is the unique LUB.
  const upperInL = unique.filter((cand) =>
    unique.every((t) => isSubtype(t, cand, symbols, true)),
  );
  if (upperInL.length === 1) {
    return upperInL[0];
  }

  // Otherwise check common sealed supertype(s) containing every member of L
  const commonSealed = sealedSums.filter((s) =>
    unique.every((t) => isSubtype(t, s, symbols, true)),
  );
  if (commonSealed.length === 1) {
    return commonSealed[0];
  }
  if (commonSealed.length > 1) {
    // Check if there is a unique least among commonSealed
    const minimal = commonSealed.filter((s) =>
      commonSealed.every((other) => other === s || isSubtype(s, other, symbols, true)),
    );
    if (minimal.length === 1) return minimal[0];
    // Multiple incomparable sealed supertypes -> E4062 (ambiguous instantiation)
    throw new DeduktDiagnosticError(
      'E4062',
      span,
      `ambiguous generic instantiation for '${name}': incomparable common supertypes [${minimal.map(formatType).join(', ')}]`,
    );
  }

  // O12: LUB(L) = Any is NOT a valid solution unless Any occurs explicitly in L!
  const hasExplicitAny = unique.some((t) => equalType(t, T_ANY));
  if (hasExplicitAny) {
    return T_ANY;
  }

  throw new DeduktDiagnosticError(
    'E4061',
    span,
    `conflicting lower bounds for '${name}': [${unique.map(formatType).join(', ')}] have no valid LUB (Any is forbidden unless explicit in bounds)`,
  );
}

function computePrincipalGLB(
  name: string,
  upper: readonly Type[],
  symbols: SymbolTable,
  span: SourceSpan,
): Type {
  const unique = dedupTypes(upper);
  const lowerInU = unique.filter((cand) =>
    unique.every((t) => isSubtype(cand, t, symbols, true)),
  );
  if (lowerInU.length === 1) {
    return lowerInU[0];
  }
  if (lowerInU.length > 1) {
    throw new DeduktDiagnosticError(
      'E4062',
      span,
      `ambiguous generic instantiation for '${name}': incomparable upper bounds`,
    );
  }

  // O12: GLB(U) = Nothing is NOT valid unless Nothing occurs explicitly in U!
  if (unique.some((t) => equalType(t, T_NOTHING))) {
    return T_NOTHING;
  }

  throw new DeduktDiagnosticError(
    'E4061',
    span,
    `conflicting upper bounds for '${name}': [${unique.map(formatType).join(', ')}] have no valid GLB`,
  );
}

function verifyBounds(
  name: string,
  sol: Type,
  b: ParamBounds,
  symbols: SymbolTable,
  span: SourceSpan,
): void {
  for (const lo of b.lower) {
    if (!isSubtype(lo, sol, symbols, true)) {
      throw new DeduktDiagnosticError(
        'E4061',
        span,
        `solution '${formatType(sol)}' for '${name}' violates lower bound '${formatType(lo)}'`,
      );
    }
  }
  for (const hi of b.upper) {
    if (!isSubtype(sol, hi, symbols, true)) {
      throw new DeduktDiagnosticError(
        'E4061',
        span,
        `solution '${formatType(sol)}' for '${name}' violates upper bound '${formatType(hi)}'`,
      );
    }
  }
}

function dedupTypes(types: readonly Type[]): Type[] {
  const out: Type[] = [];
  for (const t of types) {
    if (!out.some((x) => equalType(x, t))) out.push(t);
  }
  return out;
}

export function negatePolarity(p: Polarity): Polarity {
  if (p === '+') return '-';
  if (p === '-') return '+';
  return p;
}

export function joinPolarity(a: Polarity, b: Polarity): Polarity {
  if (a === '0') return b;
  if (b === '0') return a;
  if (a === b) return a;
  return '+-';
}

export function composePolarity(q: Polarity, p: Polarity): Polarity {
  if (q === '0' || p === '0') return '0';
  if (q === '+') return p;
  if (q === '-') return negatePolarity(p);
  return '+-';
}

export function varianceToPolarity(v: Variance): Polarity {
  if (v === 'Covariant') return '+';
  if (v === 'Contravariant') return '-';
  return '+-';
}

/**
 * [TYPE-VAR-005]: Computes polarity π_α(T) of type parameter `paramName` in `ty`.
 * `paramVariances` maps generic constructor names to their parameter variances.
 */
export function computeTypePolarity(
  paramName: string,
  ty: Type,
  paramVariances: ReadonlyMap<string, readonly Variance[]> = new Map(),
): Polarity {
  switch (ty.kind) {
    case 'Prim':
      return '0';
    case 'TypeVar':
      return ty.name === paramName ? '+' : '0';
    case 'List':
      return composePolarity('+', computeTypePolarity(paramName, ty.element, paramVariances));
    case 'Tuple':
      return ty.elements.reduce<Polarity>(
        (acc, el) => joinPolarity(acc, computeTypePolarity(paramName, el, paramVariances)),
        '0',
      );
    case 'Func': {
      let pol: Polarity = '0';
      for (const p of ty.params) {
        pol = joinPolarity(
          pol,
          negatePolarity(computeTypePolarity(paramName, p.type, paramVariances)),
        );
      }
      pol = joinPolarity(pol, computeTypePolarity(paramName, ty.ret, paramVariances));
      return pol;
    }
    case 'Context':
    case 'Sealed':
    case 'App': {
      const vars = paramVariances.get(ty.name);
      let pol: Polarity = '0';
      for (let i = 0; i < ty.typeArgs.length; i++) {
        const q = vars?.[i] ? varianceToPolarity(vars[i]) : '+-';
        pol = joinPolarity(
          pol,
          composePolarity(q, computeTypePolarity(paramName, ty.typeArgs[i], paramVariances)),
        );
      }
      return pol;
    }
  }
}

/**
 * [TYPE-VAR-002..003] & [TYPE-VAR-005] (Audit Fix #8):
 * Checks that every `out T` has computed polarity `0` or `+` and every `in T`
 * has computed polarity `0` or `-`; violations emit E4063.
 * `mut` fields compose with `±`; `effect` parameters have polarity `0` for type vars.
 */
export function checkVarianceAnnotations(
  params: readonly { readonly name: string; readonly variance: Variance; readonly isEffectParam?: boolean; readonly span: SourceSpan }[],
  fields: readonly VarianceFieldCheck[],
  paramVariances: ReadonlyMap<string, readonly Variance[]> = new Map(),
): ReadonlyMap<string, Polarity> {
  const result = new Map<string, Polarity>();

  for (const p of params) {
    if (p.isEffectParam) {
      // [TYPE-VAR-005] Audit Fix #8: effect parameter is `+` in covariant function-effect position
      result.set(p.name, '+');
      if (p.variance === 'Contravariant') {
        throw new DeduktDiagnosticError(
          'E4063',
          p.span,
          `effect parameter '${p.name}' cannot be contravariant`,
        );
      }
      continue;
    }

    let pol: Polarity = '0';
    for (const f of fields) {
      const fPol = computeTypePolarity(p.name, f.type, paramVariances);
      const effective = f.isMut ? composePolarity('+-', fPol) : fPol;
      pol = joinPolarity(pol, effective);
    }
    result.set(p.name, pol);

    if (p.variance === 'Covariant' && pol !== '0' && pol !== '+') {
      throw new DeduktDiagnosticError(
        'E4063',
        p.span,
        `covariant parameter 'out ${p.name}' occurs in invalid polarity '${pol}'`,
      );
    }
    if (p.variance === 'Contravariant' && pol !== '0' && pol !== '-') {
      throw new DeduktDiagnosticError(
        'E4063',
        p.span,
        `contravariant parameter 'in ${p.name}' occurs in invalid polarity '${pol}'`,
      );
    }
  }

  return result;
}
