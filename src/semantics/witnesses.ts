import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { equalType, formatType, type Type } from './index.ts';
import type { WitnessGoal } from './WitnessGoal.ts';
import type { WitnessCandidate } from './WitnessCandidate.ts';
import type { WitnessTier } from './WitnessTier.ts';
import type { ResolvedWitness } from './ResolvedWitness.ts';
import type { WitnessResolveOptions } from './WitnessResolveOptions.ts';

// ============================================================================
// Structural Size & α-Equivalence Helpers ([PROP-WIT-005])
// ============================================================================

export function typeSize(t: Type): number {
  switch (t.kind) {
    case 'Prim':
    case 'TypeVar':
      return 1;
    case 'List':
      return 1 + typeSize(t.element);
    case 'Tuple':
      return 1 + t.elements.reduce((acc, el) => acc + typeSize(el), 0);
    case 'Func':
      return (
        1 +
        t.params.reduce((acc, p) => acc + typeSize(p.type), 0) +
        typeSize(t.ret)
      );
    case 'Context':
    case 'Sealed':
    case 'App':
      return 1 + t.typeArgs.reduce((acc, a) => acc + typeSize(a), 0);
  }
}

export function goalSize(g: WitnessGoal): number {
  return 1 + g.args.reduce((acc, a) => acc + typeSize(a), 0);
}

/** Canonical α-equivalence key for cycle detection ([PROP-WIT-005]). */
function canonicalGoalKey(g: WitnessGoal): string {
  const varMap = new Map<string, number>();
  let nextIdx = 0;

  const normType = (t: Type): string => {
    switch (t.kind) {
      case 'Prim':
        return `P:${t.name}`;
      case 'TypeVar': {
        let idx = varMap.get(t.name);
        if (idx === undefined) {
          idx = nextIdx++;
          varMap.set(t.name, idx);
        }
        return `V:${idx}`;
      }
      case 'List':
        return `List<${normType(t.element)}>`;
      case 'Tuple':
        return `Tuple<${t.elements.map(normType).join(',')}>`;
      case 'Func':
        return `Fn(${t.params.map((p) => normType(p.type)).join(',')})->${normType(t.ret)}`;
      case 'Context':
      case 'Sealed':
      case 'App':
        return `${t.kind}:${t.name}<${t.typeArgs.map(normType).join(',')}>`;
    }
  };

  return `${g.property}<${g.args.map(normType).join(',')}>`;
}

// ============================================================================
// Pattern Matching & Substitution
// ============================================================================

export function substituteTypeVars(
  t: Type,
  subst: ReadonlyMap<string, Type>,
): Type {
  switch (t.kind) {
    case 'Prim':
      return t;
    case 'TypeVar':
      return subst.get(t.name) ?? t;
    case 'List':
      return { kind: 'List', element: substituteTypeVars(t.element, subst) };
    case 'Tuple':
      return {
        kind: 'Tuple',
        elements: t.elements.map((el) => substituteTypeVars(el, subst)),
      };
    case 'Func':
      return {
        kind: 'Func',
        params: t.params.map((p) => ({
          name: p.name,
          type: substituteTypeVars(p.type, subst),
        })),
        ret: substituteTypeVars(t.ret, subst),
        effects: t.effects,
      };
    case 'Context':
      return {
        ...t,
        typeArgs: t.typeArgs.map((a) => substituteTypeVars(a, subst)),
      };
    case 'Sealed':
      return {
        ...t,
        typeArgs: t.typeArgs.map((a) => substituteTypeVars(a, subst)),
      };
    case 'App':
      return {
        ...t,
        typeArgs: t.typeArgs.map((a) => substituteTypeVars(a, subst)),
      };
  }
}

function substituteGoal(
  g: WitnessGoal,
  subst: ReadonlyMap<string, Type>,
): WitnessGoal {
  return {
    property: g.property,
    args: g.args.map((a) => substituteTypeVars(a, subst)),
  };
}

/**
 * Matches `pattern` (quantified over `patternVars`) against `target`.
 * Returns the substitution σ with `pattern[σ] == target`, or `null`.
 */
function matchType(
  pattern: Type,
  target: Type,
  patternVars: ReadonlySet<string>,
  subst: Map<string, Type>,
): boolean {
  if (pattern.kind === 'TypeVar' && patternVars.has(pattern.name)) {
    const existing = subst.get(pattern.name);
    if (existing !== undefined) {
      return equalType(existing, target);
    }
    subst.set(pattern.name, target);
    return true;
  }

  if (pattern.kind !== target.kind) return false;
  switch (pattern.kind) {
    case 'Prim':
      return pattern.name === (target as { name: string }).name;
    case 'TypeVar':
      return pattern.name === (target as { name: string }).name;
    case 'List':
      return matchType(
        pattern.element,
        (target as { element: Type }).element,
        patternVars,
        subst,
      );
    case 'Tuple': {
      const tt = target as { elements: readonly Type[] };
      if (pattern.elements.length !== tt.elements.length) return false;
      return pattern.elements.every((el, i) =>
        matchType(el, tt.elements[i], patternVars, subst),
      );
    }
    case 'Func': {
      const tf = target as { params: readonly { type: Type }[]; ret: Type };
      if (pattern.params.length !== tf.params.length) return false;
      return (
        pattern.params.every((p, i) =>
          matchType(p.type, tf.params[i].type, patternVars, subst),
        ) && matchType(pattern.ret, tf.ret, patternVars, subst)
      );
    }
    case 'Context':
    case 'Sealed':
    case 'App': {
      const ta = target as { name: string; typeArgs: readonly Type[] };
      if (pattern.name !== ta.name) return false;
      if (pattern.typeArgs.length !== ta.typeArgs.length) return false;
      return pattern.typeArgs.every((a, i) =>
        matchType(a, ta.typeArgs[i], patternVars, subst),
      );
    }
  }
}

function matchGoal(
  pattern: WitnessGoal,
  target: WitnessGoal,
  patternVars: readonly string[],
): Map<string, Type> | null {
  if (pattern.property !== target.property) return null;
  if (pattern.args.length !== target.args.length) return null;
  const subst = new Map<string, Type>();
  const varSet = new Set(patternVars);
  for (let i = 0; i < pattern.args.length; i++) {
    if (!matchType(pattern.args[i], target.args[i], varSet, subst)) {
      return null;
    }
  }
  return subst;
}

/**
 * [PROP-WIT-007]: W1 is at least as specific as W2 iff W1's conclusion is an
 * instance of W2's conclusion. W1 is strictly more specific iff the converse fails.
 */
function isAtLeastAsSpecific(
  w1: WitnessCandidate,
  w2: WitnessCandidate,
): boolean {
  // Rename w1's type params to rigid fresh names so they don't collide with w2's
  const rename = new Map<string, Type>();
  for (const tp of w1.typeParams) {
    rename.set(tp, {
      kind: 'TypeVar',
      sym: { module: '<rigid>', id: 0 },
      name: `__rigid_${tp}`,
    });
  }
  const rigidW1 = substituteGoal(w1.conclusion, rename);
  return matchGoal(w2.conclusion, rigidW1, w2.typeParams) !== null;
}

function isStrictlyMoreSpecific(
  w1: WitnessCandidate,
  w2: WitnessCandidate,
): boolean {
  return isAtLeastAsSpecific(w1, w2) && !isAtLeastAsSpecific(w2, w1);
}

// ============================================================================
// Main Witness Resolution Entry Point ([PROP-WIT-002..008])
// ============================================================================

export function resolveWitness(
  goal: WitnessGoal,
  tiers: readonly WitnessTier[],
  options: WitnessResolveOptions,
): ResolvedWitness {
  // [PROP-WIT-003]: Explicit witness bypasses implicit tier search
  if (options.explicitWitness) {
    const w = options.explicitWitness;
    const subst = matchGoal(w.conclusion, goal, w.typeParams);
    if (!subst) {
      throw new DeduktDiagnosticError(
        'E4010',
        options.span,
        `explicit witness '${w.name}' does not match goal '${formatGoal(goal)}'`,
      );
    }
    const premiseWitnesses = resolvePremises(
      w,
      subst,
      goal,
      tiers,
      [canonicalGoalKey(goal)],
      options.span,
    );
    return {
      candidate: w,
      tierName: '<explicit>',
      substitution: subst,
      premiseWitnesses,
    };
  }

  return resolveInternal(goal, tiers, [], options.span);
}

function resolveInternal(
  goal: WitnessGoal,
  tiers: readonly WitnessTier[],
  goalStack: readonly string[],
  span: SourceSpan,
): ResolvedWitness {
  const gKey = canonicalGoalKey(goal);
  if (goalStack.includes(gKey)) {
    throw new DeduktDiagnosticError(
      'E4012',
      span,
      `cyclic witness resolution detected for '${formatGoal(goal)}'`,
    );
  }
  const nextStack = [...goalStack, gKey];

  for (const tier of tiers) {
    const applicable: ResolvedWitness[] = [];

    for (const cand of tier.candidates) {
      const subst = matchGoal(cand.conclusion, goal, cand.typeParams);
      if (!subst) continue;

      try {
        const premiseWitnesses = resolvePremises(
          cand,
          subst,
          goal,
          tiers,
          nextStack,
          span,
        );
        applicable.push({
          candidate: cand,
          tierName: tier.name,
          substitution: subst,
          premiseWitnesses,
        });
      } catch (err) {
        if (err instanceof DeduktDiagnosticError) {
          // [PROP-WIT-008] (Audit Fix #8): Ambiguous premise (E4011) or cycle (E4012)
          // MUST halt immediately without falling back to lower tiers!
          if (err.diagnostic.code === 'E4011' || err.diagnostic.code === 'E4012') {
            throw err;
          }
          // [PROP-WIT-006]: Unresolvable premise (E4010) makes candidate inapplicable.
          if (err.diagnostic.code === 'E4010') {
            continue;
          }
        }
        throw err;
      }
    }

    if (applicable.length === 0) {
      continue; // Try next tier
    }

    if (applicable.length === 1) {
      return applicable[0];
    }

    // [PROP-WIT-008]: Within the first tier with applicable candidates, select
    // the unique strictly most-specific one; any tie halts immediately with E4011.
    const winners = applicable.filter((w) =>
      applicable.every(
        (other) =>
          other === w || isStrictlyMoreSpecific(w.candidate, other.candidate),
      ),
    );
    if (winners.length === 1) {
      return winners[0];
    }

    throw new DeduktDiagnosticError(
      'E4011',
      span,
      `ambiguous witness for '${formatGoal(goal)}' in tier '${tier.name}': candidates [${applicable.map((a) => a.candidate.name).join(', ')}]`,
    );
  }

  throw new DeduktDiagnosticError(
    'E4010',
    span,
    `no applicable witness found for '${formatGoal(goal)}'`,
  );
}

function resolvePremises(
  cand: WitnessCandidate,
  subst: ReadonlyMap<string, Type>,
  parentGoal: WitnessGoal,
  tiers: readonly WitnessTier[],
  goalStack: readonly string[],
  span: SourceSpan,
): ResolvedWitness[] {
  const parentSize = goalSize(parentGoal);
  const resolved: ResolvedWitness[] = [];

  for (const prem of cand.premises) {
    const subgoal = substituteGoal(prem, subst);
    // [PROP-WIT-005]: Paterson strictly-smaller structural size condition
    if (goalSize(subgoal) >= parentSize) {
      throw new DeduktDiagnosticError(
        'E4012',
        span,
        `non-decreasing recursive witness subgoal '${formatGoal(subgoal)}' from '${formatGoal(parentGoal)}' (Paterson condition)`,
      );
    }
    resolved.push(resolveInternal(subgoal, tiers, goalStack, span));
  }

  return resolved;
}

function formatGoal(g: WitnessGoal): string {
  return `${g.property}<${g.args.map(formatType).join(', ')}>`;
}
