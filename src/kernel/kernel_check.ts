import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { K_LZERO, K_PROP, alphaEqual, axiomSort, extendAssum, extendDef, formatKLevel, formatKSort, formatKTerm, freeLevelVars, hasFreeVar, instTerm, kApp, kFst, kLMax, kSnd, kSort, kTypeSort, kVar, lookupCtxDef, lookupCtxType, shiftTerm, sortOfPi, sortOfSigma, substLevel, substTermLevels, unwindApp, type KConstDecl, type KCtx, type KIndBlockDecl, type KLevel, type KLevelConstraint, type KSort, type KTerm, type KTypeSort, type KernelEnv } from './index.ts';
import { buildConstructorType, buildEliminatorType, buildFamilyType, checkEliminationAllowed, compileInductiveBlock, tryReduceIota, type InductiveCheckHooks } from './index.ts';
import type { AtomicLevelTerm } from './AtomicLevelTerm.ts';
import type { DiffEdge } from './DiffEdge.ts';
import type { DisjunctiveConstraint } from './DisjunctiveConstraint.ts';
import type { DiffGraph } from './DiffGraph.ts';
import type { KernelUnivCtx } from './KernelUnivCtx.ts';
import type { KernelCheckOptions } from './KernelCheckOptions.ts';
import type { CheckerState } from './CheckerState.ts';
import type { CollectedSplice } from './CollectedSplice.ts';

const DEFAULT_SPAN: SourceSpan = { line: 1, col: 1, endLine: 1, endCol: 1 };

function spanOf(span?: SourceSpan): SourceSpan {
  return span ?? DEFAULT_SPAN;
}

// ============================================================================
// [NUM-REAL-008] & [REAL-DEN-005]: Representation-Dependent Real Operations
// ============================================================================

export const FORBIDDEN_REAL_KERNEL_OPS: ReadonlySet<string> = new Set([
  'approx',
  'toFloat64',
  'separate',
  'divApprox',
  'sqrtApprox',
  'logApprox',
]);

export function isForbiddenRealOpName(name: string): boolean {
  if (FORBIDDEN_REAL_KERNEL_OPS.has(name)) return true;
  if (name.startsWith('Real.')) {
    return FORBIDDEN_REAL_KERNEL_OPS.has(name.slice('Real.'.length));
  }
  return false;
}

export function checkNoForbiddenRealOps(
  env: KernelEnv,
  term: KTerm,
  visitedConsts: Set<string> = new Set(),
): void {
  switch (term.kind) {
    case 'Var':
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return;
    case 'Const': {
      if (isForbiddenRealOpName(term.name)) {
        throw new DeduktDiagnosticError(
          'E6003',
          spanOf(term.span),
          `[NUM-REAL-008] representation-dependent Real operation '${term.name}' is not admissible in the kernel`,
        );
      }
      if (!visitedConsts.has(term.name)) {
        visitedConsts.add(term.name);
        const decl = env.constants.get(term.name);
        if (decl) {
          checkNoForbiddenRealOps(env, decl.type, visitedConsts);
          if (decl.value) {
            checkNoForbiddenRealOps(env, decl.value, visitedConsts);
          }
        }
      }
      return;
    }
    case 'Pi':
      checkNoForbiddenRealOps(env, term.domain, visitedConsts);
      checkNoForbiddenRealOps(env, term.codomain, visitedConsts);
      return;
    case 'Lam':
      checkNoForbiddenRealOps(env, term.domain, visitedConsts);
      checkNoForbiddenRealOps(env, term.body, visitedConsts);
      return;
    case 'App':
      checkNoForbiddenRealOps(env, term.fn, visitedConsts);
      checkNoForbiddenRealOps(env, term.arg, visitedConsts);
      return;
    case 'Let':
      checkNoForbiddenRealOps(env, term.type, visitedConsts);
      checkNoForbiddenRealOps(env, term.value, visitedConsts);
      checkNoForbiddenRealOps(env, term.body, visitedConsts);
      return;
    case 'Sigma':
      checkNoForbiddenRealOps(env, term.firstType, visitedConsts);
      checkNoForbiddenRealOps(env, term.secondType, visitedConsts);
      return;
    case 'Pair':
      checkNoForbiddenRealOps(env, term.sigmaType, visitedConsts);
      checkNoForbiddenRealOps(env, term.first, visitedConsts);
      checkNoForbiddenRealOps(env, term.second, visitedConsts);
      return;
    case 'Fst':
    case 'Snd':
      checkNoForbiddenRealOps(env, term.pair, visitedConsts);
      return;
    case 'ExprType':
      checkNoForbiddenRealOps(env, term.inner, visitedConsts);
      return;
    case 'Quote':
      checkNoForbiddenRealOps(env, term.body, visitedConsts);
      return;
    case 'Splice':
      checkNoForbiddenRealOps(env, term.expr, visitedConsts);
      return;
  }
}

// ============================================================================
// [KERN-UNIV-001]: Explicit Universe Checking & Entailment (No Inference)
// ============================================================================

const ZERO_NODE = '__ZERO__';

const MAX_UNIV_BRANCHES = 1024;

function flattenLevel(level: KLevel, extraOffset = 0): AtomicLevelTerm[] {
  switch (level.kind) {
    case 'KLevelZero':
      return [{ base: ZERO_NODE, offset: extraOffset }];
    case 'KLevelVar':
      return [{ base: level.name, offset: extraOffset }];
    case 'KLevelSucc':
      return flattenLevel(level.of, extraOffset + 1);
    case 'KLevelMax':
      return [
        ...flattenLevel(level.left, extraOffset),
        ...flattenLevel(level.right, extraOffset),
      ];
  }
}

function solveDiffBranch(nodeList: readonly string[], edges: readonly DiffEdge[]): DiffGraph | null {
  const n = nodeList.length;
  const idxOf = new Map<string, number>();
  for (let i = 0; i < n; i++) idxOf.set(nodeList[i], i);

  const NEG_INF = Number.NEGATIVE_INFINITY;
  const dist: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : NEG_INF)),
  );

  for (const e of edges) {
    const u = idxOf.get(e.from)!;
    const v = idxOf.get(e.to)!;
    if (e.weight > dist[u][v]) {
      dist[u][v] = e.weight;
    }
  }

  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      if (dist[i][k] === NEG_INF) continue;
      for (let j = 0; j < n; j++) {
        if (dist[k][j] === NEG_INF) continue;
        const cand = dist[i][k] + dist[k][j];
        if (cand > dist[i][j]) {
          dist[i][j] = cand;
        }
      }
    }
  }

  for (let i = 0; i < n; i++) {
    if (dist[i][i] > 0) return null;
  }

  return { idxOf, dist };
}

export function buildUniverseContext(
  levelParams: readonly string[] = [],
  constraints: readonly KLevelConstraint[] = [],
): KernelUnivCtx {
  const declaredVars = new Set<string>(levelParams);
  const nodeList = [ZERO_NODE, ...declaredVars];

  const baseEdges: DiffEdge[] = [];
  for (const v of declaredVars) {
    baseEdges.push({ from: ZERO_NODE, to: v, weight: 0 });
  }

  const disjuncts: DisjunctiveConstraint[] = [];

  for (const c of constraints) {
    const span = spanOf(c.span);
    for (const v of freeLevelVars(c.lhs)) {
      if (!declaredVars.has(v)) {
        throw new DeduktDiagnosticError(
          'E4071',
          span,
          `undeclared universe level variable '${v}' in constraint (kernel performs no inference)`,
        );
      }
    }
    for (const v of freeLevelVars(c.rhs)) {
      if (!declaredVars.has(v)) {
        throw new DeduktDiagnosticError(
          'E4071',
          span,
          `undeclared universe level variable '${v}' in constraint (kernel performs no inference)`,
        );
      }
    }

    const lhsAtoms = flattenLevel(c.lhs, c.strict ? 1 : 0);
    const rhsAtoms = flattenLevel(c.rhs, 0);

    if (rhsAtoms.length === 1) {
      const rhs = rhsAtoms[0];
      for (const lhs of lhsAtoms) {
        baseEdges.push({
          from: lhs.base,
          to: rhs.base,
          weight: lhs.offset - rhs.offset,
        });
      }
    } else {
      for (const lhs of lhsAtoms) {
        disjuncts.push({ lhs, rhsBranches: rhsAtoms, span });
      }
    }
  }

  const branches: DiffGraph[] = [];
  let explored = 0;

  function expand(idx: number, currentEdges: DiffEdge[]): void {
    if (idx === disjuncts.length) {
      explored++;
      if (explored > MAX_UNIV_BRANCHES) {
        throw new DeduktDiagnosticError(
          'E4071',
          disjuncts[disjuncts.length - 1]?.span ?? DEFAULT_SPAN,
          `universe constraint disjunction branch limit (${MAX_UNIV_BRANCHES}) exceeded`,
        );
      }
      const solved = solveDiffBranch(nodeList, currentEdges);
      if (solved !== null) {
        branches.push(solved);
      }
      return;
    }

    const d = disjuncts[idx];
    for (const rhs of d.rhsBranches) {
      currentEdges.push({
        from: d.lhs.base,
        to: rhs.base,
        weight: d.lhs.offset - rhs.offset,
      });
      expand(idx + 1, currentEdges);
      currentEdges.pop();
    }
  }

  expand(0, [...baseEdges]);

  if (branches.length === 0) {
    const culpritSpan = constraints[0]?.span ?? DEFAULT_SPAN;
    throw new DeduktDiagnosticError(
      'E4070',
      culpritSpan,
      `[KERN-UNIV-001] universe constraint set Φ is not admissible (no assignment in ℕ satisfies Φ)`,
    );
  }

  return { declaredVars, constraints, branches };
}

export const EMPTY_UNIV_CTX: KernelUnivCtx = buildUniverseContext([], []);

export function checkLevelDeclared(
  univ: KernelUnivCtx,
  level: KLevel,
  span?: SourceSpan,
): void {
  for (const v of freeLevelVars(level)) {
    if (!univ.declaredVars.has(v)) {
      throw new DeduktDiagnosticError(
        'E4071',
        spanOf(span),
        `undeclared universe level variable '${v}' (kernel performs no inference)`,
      );
    }
  }
}

export function entailsLevelLeq(
  univ: KernelUnivCtx,
  lhs: KLevel,
  rhs: KLevel,
  strict = false,
  span?: SourceSpan,
): boolean {
  checkLevelDeclared(univ, lhs, span);
  checkLevelDeclared(univ, rhs, span);

  const lhsAtoms = flattenLevel(lhs, strict ? 1 : 0);
  const rhsAtoms = flattenLevel(rhs, 0);

  for (const branch of univ.branches) {
    for (const lAtom of lhsAtoms) {
      const u = branch.idxOf.get(lAtom.base)!;
      const satisfiedInBranch = rhsAtoms.some((rAtom) => {
        const v = branch.idxOf.get(rAtom.base)!;
        const needed = lAtom.offset - rAtom.offset;
        return branch.dist[u][v] >= needed;
      });
      if (!satisfiedInBranch) return false;
    }
  }
  return true;
}

export function entailsLevelEq(
  univ: KernelUnivCtx,
  a: KLevel,
  b: KLevel,
  span?: SourceSpan,
): boolean {
  return entailsLevelLeq(univ, a, b, false, span) && entailsLevelLeq(univ, b, a, false, span);
}

function entailsSortEq(univ: KernelUnivCtx, a: KSort, b: KSort, span?: SourceSpan): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === 'Prop'
    ? true
    : entailsLevelEq(univ, a.level, (b as KTypeSort).level, span);
}

const DEFAULT_MAX_FUEL = 10_000;

function makeState(
  env: KernelEnv,
  univ: KernelUnivCtx,
  options: KernelCheckOptions = {},
): CheckerState {
  const maxFuel = options.maxFuel ?? DEFAULT_MAX_FUEL;
  return { env, univ, fuel: maxFuel, maxFuel };
}

function consumeFuel(state: CheckerState, span?: SourceSpan): void {
  state.fuel--;
  if (state.fuel < 0) {
    throw new DeduktDiagnosticError(
      'E4008',
      spanOf(span),
      `conversion fuel exhausted (limit: ${state.maxFuel})`,
    );
  }
}

function commonTypeSort(s1: KSort, s2: KSort): KSort | null {
  if (s1.kind === 'Prop' && s2.kind === 'Prop') return K_PROP;
  if (s1.kind === 'Type' && s2.kind === 'Type') {
    return kTypeSort(kLMax(s1.level, s2.level));
  }
  return null;
}

function verifyLevelInstantiation(
  univ: KernelUnivCtx,
  itemName: string,
  levelParams: readonly string[],
  constraints: readonly KLevelConstraint[],
  levels: readonly KLevel[],
  span?: SourceSpan,
): Map<string, KLevel> {
  if (levels.length !== levelParams.length) {
    throw new DeduktDiagnosticError(
      'E4071',
      spanOf(span),
      `'${itemName}' expects ${levelParams.length} explicit universe level(s), got ${levels.length}`,
    );
  }
  const levelMap = new Map<string, KLevel>();
  for (let i = 0; i < levelParams.length; i++) {
    checkLevelDeclared(univ, levels[i], span);
    levelMap.set(levelParams[i], levels[i]);
  }
  for (const constraint of constraints) {
    const instLhs = substLevel(constraint.lhs, levelMap);
    const instRhs = substLevel(constraint.rhs, levelMap);
    if (!entailsLevelLeq(univ, instLhs, instRhs, constraint.strict ?? false, span)) {
      const op = constraint.strict ? '<' : '<=';
      throw new DeduktDiagnosticError(
        'E4070',
        spanOf(span),
        `[KERN-UNIV-001] universe constraint ${formatKLevel(instLhs)} ${op} ${formatKLevel(instRhs)} required by '${itemName}' is not entailed by Φ`,
      );
    }
  }
  return levelMap;
}

function checkQuoteCaptureAndCollectSplices(
  term: KTerm,
  localDepth: number,
  quoteDepth: number,
  splices: CollectedSplice[],
): void {
  switch (term.kind) {
    case 'Var':
      if (term.index >= localDepth) {
        throw new DeduktDiagnosticError(
          'E6003',
          spanOf(term.span),
          `[KERN-QUOTE-002] direct capture of enclosing local variable (#${term.index}) inside kernel quotation; pass it via splice`,
        );
      }
      return;
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return;
    case 'Splice':
      if (quoteDepth === 1) {
        splices.push({ expr: term.expr, span: term.span });
        return;
      }
      checkQuoteCaptureAndCollectSplices(term.expr, localDepth, quoteDepth - 1, splices);
      return;
    case 'Quote':
      checkQuoteCaptureAndCollectSplices(term.body, 0, quoteDepth + 1, splices);
      return;
    case 'Pi':
      checkQuoteCaptureAndCollectSplices(term.domain, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.codomain, localDepth + 1, quoteDepth, splices);
      return;
    case 'Lam':
      checkQuoteCaptureAndCollectSplices(term.domain, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.body, localDepth + 1, quoteDepth, splices);
      return;
    case 'App':
      checkQuoteCaptureAndCollectSplices(term.fn, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.arg, localDepth, quoteDepth, splices);
      return;
    case 'Let':
      checkQuoteCaptureAndCollectSplices(term.type, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.value, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.body, localDepth + 1, quoteDepth, splices);
      return;
    case 'Sigma':
      checkQuoteCaptureAndCollectSplices(term.firstType, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.secondType, localDepth + 1, quoteDepth, splices);
      return;
    case 'Pair':
      checkQuoteCaptureAndCollectSplices(term.sigmaType, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.first, localDepth, quoteDepth, splices);
      checkQuoteCaptureAndCollectSplices(term.second, localDepth, quoteDepth, splices);
      return;
    case 'Fst':
    case 'Snd':
      checkQuoteCaptureAndCollectSplices(term.pair, localDepth, quoteDepth, splices);
      return;
    case 'ExprType':
      checkQuoteCaptureAndCollectSplices(term.inner, localDepth, quoteDepth, splices);
      return;
  }
}

function replaceSplicesWithHoles(
  term: KTerm,
  localDepth: number,
  quoteDepth: number,
  totalSplices: number,
  cursor: { next: number },
): KTerm {
  switch (term.kind) {
    case 'Var':
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return term;
    case 'Splice':
      if (quoteDepth === 1) {
        const i = cursor.next++;
        return kVar(localDepth + (totalSplices - 1 - i), term.span);
      }
      return {
        ...term,
        expr: replaceSplicesWithHoles(term.expr, localDepth, quoteDepth - 1, totalSplices, cursor),
      };
    case 'Quote':
      return {
        ...term,
        body: replaceSplicesWithHoles(term.body, 0, quoteDepth + 1, totalSplices, cursor),
      };
    case 'Pi':
      return {
        ...term,
        domain: replaceSplicesWithHoles(term.domain, localDepth, quoteDepth, totalSplices, cursor),
        codomain: replaceSplicesWithHoles(
          term.codomain,
          localDepth + 1,
          quoteDepth,
          totalSplices,
          cursor,
        ),
      };
    case 'Lam':
      return {
        ...term,
        domain: replaceSplicesWithHoles(term.domain, localDepth, quoteDepth, totalSplices, cursor),
        body: replaceSplicesWithHoles(term.body, localDepth + 1, quoteDepth, totalSplices, cursor),
      };
    case 'App':
      return {
        ...term,
        fn: replaceSplicesWithHoles(term.fn, localDepth, quoteDepth, totalSplices, cursor),
        arg: replaceSplicesWithHoles(term.arg, localDepth, quoteDepth, totalSplices, cursor),
      };
    case 'Let':
      return {
        ...term,
        type: replaceSplicesWithHoles(term.type, localDepth, quoteDepth, totalSplices, cursor),
        value: replaceSplicesWithHoles(term.value, localDepth, quoteDepth, totalSplices, cursor),
        body: replaceSplicesWithHoles(term.body, localDepth + 1, quoteDepth, totalSplices, cursor),
      };
    case 'Sigma':
      return {
        ...term,
        firstType: replaceSplicesWithHoles(
          term.firstType,
          localDepth,
          quoteDepth,
          totalSplices,
          cursor,
        ),
        secondType: replaceSplicesWithHoles(
          term.secondType,
          localDepth + 1,
          quoteDepth,
          totalSplices,
          cursor,
        ),
      };
    case 'Pair':
      return {
        ...term,
        sigmaType: replaceSplicesWithHoles(
          term.sigmaType,
          localDepth,
          quoteDepth,
          totalSplices,
          cursor,
        ),
        first: replaceSplicesWithHoles(term.first, localDepth, quoteDepth, totalSplices, cursor),
        second: replaceSplicesWithHoles(term.second, localDepth, quoteDepth, totalSplices, cursor),
      };
    case 'Fst':
    case 'Snd':
      return {
        ...term,
        pair: replaceSplicesWithHoles(term.pair, localDepth, quoteDepth, totalSplices, cursor),
      };
    case 'ExprType':
      return {
        ...term,
        inner: replaceSplicesWithHoles(term.inner, localDepth, quoteDepth, totalSplices, cursor),
      };
  }
}

function normalizeQuoteBody(
  state: CheckerState,
  ctx: KCtx,
  body: KTerm,
  quoteDepth = 1,
): KTerm {
  switch (body.kind) {
    case 'Var':
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return body;
    case 'Splice':
      if (quoteDepth === 1) {
        const mW = whnfInternal(state, ctx, body.expr);
        if (mW.kind === 'Quote') {
          consumeFuel(state, body.span);
          return normalizeQuoteBody(state, ctx, mW.body, 1);
        }
        return mW === body.expr ? body : { ...body, expr: mW };
      }
      return { ...body, expr: normalizeQuoteBody(state, ctx, body.expr, quoteDepth - 1) };
    case 'Quote':
      return { ...body, body: normalizeQuoteBody(state, ctx, body.body, quoteDepth + 1) };
    case 'Pi':
      return {
        ...body,
        domain: normalizeQuoteBody(state, ctx, body.domain, quoteDepth),
        codomain: normalizeQuoteBody(state, ctx, body.codomain, quoteDepth),
      };
    case 'Lam':
      return {
        ...body,
        domain: normalizeQuoteBody(state, ctx, body.domain, quoteDepth),
        body: normalizeQuoteBody(state, ctx, body.body, quoteDepth),
      };
    case 'App':
      return {
        ...body,
        fn: normalizeQuoteBody(state, ctx, body.fn, quoteDepth),
        arg: normalizeQuoteBody(state, ctx, body.arg, quoteDepth),
      };
    case 'Let':
      return {
        ...body,
        type: normalizeQuoteBody(state, ctx, body.type, quoteDepth),
        value: normalizeQuoteBody(state, ctx, body.value, quoteDepth),
        body: normalizeQuoteBody(state, ctx, body.body, quoteDepth),
      };
    case 'Sigma':
      return {
        ...body,
        firstType: normalizeQuoteBody(state, ctx, body.firstType, quoteDepth),
        secondType: normalizeQuoteBody(state, ctx, body.secondType, quoteDepth),
      };
    case 'Pair':
      return {
        ...body,
        sigmaType: normalizeQuoteBody(state, ctx, body.sigmaType, quoteDepth),
        first: normalizeQuoteBody(state, ctx, body.first, quoteDepth),
        second: normalizeQuoteBody(state, ctx, body.second, quoteDepth),
      };
    case 'Fst':
    case 'Snd':
      return { ...body, pair: normalizeQuoteBody(state, ctx, body.pair, quoteDepth) };
    case 'ExprType':
      return { ...body, inner: normalizeQuoteBody(state, ctx, body.inner, quoteDepth) };
  }
}

function compareQuoteBodies(
  state: CheckerState,
  ctx: KCtx,
  a: KTerm,
  b: KTerm,
  quoteDepth = 1,
): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'Var':
      return a.index === (b as typeof a).index;
    case 'Sort':
      return entailsSortEq(state.univ, a.sort, (b as typeof a).sort, a.span);
    case 'Unit':
    case 'Star':
      return true;
    case 'Const': {
      const cb = b as typeof a;
      if (a.name !== cb.name || a.levels.length !== cb.levels.length) return false;
      return a.levels.every((l, i) => entailsLevelEq(state.univ, l, cb.levels[i], a.span));
    }
    case 'Ind': {
      const ib = b as typeof a;
      if (a.name !== ib.name || a.levels.length !== ib.levels.length) return false;
      return a.levels.every((l, i) => entailsLevelEq(state.univ, l, ib.levels[i], a.span));
    }
    case 'Con': {
      const cb = b as typeof a;
      if (
        a.indName !== cb.indName ||
        a.conName !== cb.conName ||
        a.levels.length !== cb.levels.length
      ) {
        return false;
      }
      return a.levels.every((l, i) => entailsLevelEq(state.univ, l, cb.levels[i], a.span));
    }
    case 'Elim': {
      const eb = b as typeof a;
      if (
        a.blockName !== eb.blockName ||
        a.memberIndex !== eb.memberIndex ||
        a.levels.length !== eb.levels.length ||
        !entailsSortEq(state.univ, a.motiveSort, eb.motiveSort, a.span)
      ) {
        return false;
      }
      return a.levels.every((l, i) => entailsLevelEq(state.univ, l, eb.levels[i], a.span));
    }
    case 'Splice': {
      const sb = b as typeof a;
      if (quoteDepth === 1) {
        const spliceTy = inferTypeInternal(state, ctx, a.expr);
        return checkDefEqInternal(state, ctx, a.expr, sb.expr, spliceTy);
      }
      return compareQuoteBodies(state, ctx, a.expr, sb.expr, quoteDepth - 1);
    }
    case 'Quote':
      return compareQuoteBodies(state, ctx, a.body, (b as typeof a).body, quoteDepth + 1);
    case 'Pi': {
      const pb = b as typeof a;
      return (
        compareQuoteBodies(state, ctx, a.domain, pb.domain, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.codomain, pb.codomain, quoteDepth)
      );
    }
    case 'Lam': {
      const lb = b as typeof a;
      return (
        compareQuoteBodies(state, ctx, a.domain, lb.domain, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.body, lb.body, quoteDepth)
      );
    }
    case 'App': {
      const ab = b as typeof a;
      return (
        compareQuoteBodies(state, ctx, a.fn, ab.fn, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.arg, ab.arg, quoteDepth)
      );
    }
    case 'Let': {
      const lb = b as typeof a;
      return (
        compareQuoteBodies(state, ctx, a.type, lb.type, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.value, lb.value, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.body, lb.body, quoteDepth)
      );
    }
    case 'Sigma': {
      const sb = b as typeof a;
      return (
        compareQuoteBodies(state, ctx, a.firstType, sb.firstType, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.secondType, sb.secondType, quoteDepth)
      );
    }
    case 'Pair': {
      const pb = b as typeof a;
      return (
        compareQuoteBodies(state, ctx, a.sigmaType, pb.sigmaType, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.first, pb.first, quoteDepth) &&
        compareQuoteBodies(state, ctx, a.second, pb.second, quoteDepth)
      );
    }
    case 'Fst':
    case 'Snd':
      return compareQuoteBodies(state, ctx, a.pair, (b as typeof a).pair, quoteDepth);
    case 'ExprType':
      return compareQuoteBodies(state, ctx, a.inner, (b as typeof a).inner, quoteDepth);
  }
}

// ============================================================================
// Weak Head Normal Form (β, fstβ, sndβ, ζ, δ, ι, ι_nest, Quote-Splice)
// ============================================================================

function whnfInternal(state: CheckerState, ctx: KCtx, term: KTerm): KTerm {
  switch (term.kind) {
    case 'Var': {
      const defVal = lookupCtxDef(ctx, term.index);
      if (defVal !== undefined) {
        consumeFuel(state, term.span);
        return whnfInternal(state, ctx, defVal);
      }
      return term;
    }
    case 'Const': {
      if (isForbiddenRealOpName(term.name)) {
        throw new DeduktDiagnosticError(
          'E6003',
          spanOf(term.span),
          `[NUM-REAL-008] representation-dependent Real operation '${term.name}' is not admissible in the kernel`,
        );
      }
      const decl = state.env.constants.get(term.name);
      if (decl && decl.transparent && decl.isPure && decl.isTotal && decl.value !== undefined) {
        consumeFuel(state, term.span);
        const levelEnv = new Map<string, KLevel>();
        for (let i = 0; i < decl.levelParams.length; i++) {
          levelEnv.set(decl.levelParams[i], term.levels[i] ?? K_LZERO);
        }
        return whnfInternal(state, ctx, substTermLevels(decl.value, levelEnv));
      }
      return term;
    }
    case 'App': {
      const fnW = whnfInternal(state, ctx, term.fn);
      if (fnW.kind === 'Lam') {
        consumeFuel(state, term.span);
        return whnfInternal(state, ctx, instTerm(term.arg, fnW.body));
      }
      const rebuilt = fnW === term.fn ? term : kApp(fnW, term.arg, term.span);
      // Check ι / ι_nest reduction when the spine is headed by an eliminator `KElim`.
      const { head, args } = unwindApp(rebuilt);
      if (head.kind === 'Elim') {
        const reduct = tryReduceIota(
          state.env,
          (t) => whnfInternal(state, ctx, t),
          head,
          args,
        );
        if (reduct !== null) {
          consumeFuel(state, term.span);
          return whnfInternal(state, ctx, reduct);
        }
      }
      return rebuilt;
    }
    case 'Let': {
      consumeFuel(state, term.span);
      return whnfInternal(state, ctx, instTerm(term.value, term.body));
    }
    case 'Fst': {
      const pW = whnfInternal(state, ctx, term.pair);
      if (pW.kind === 'Pair') {
        consumeFuel(state, term.span);
        return whnfInternal(state, ctx, pW.first);
      }
      return pW === term.pair ? term : kFst(pW, term.span);
    }
    case 'Snd': {
      const pW = whnfInternal(state, ctx, term.pair);
      if (pW.kind === 'Pair') {
        consumeFuel(state, term.span);
        return whnfInternal(state, ctx, pW.second);
      }
      return pW === term.pair ? term : kSnd(pW, term.span);
    }
    case 'Quote': {
      const normBody = normalizeQuoteBody(state, ctx, term.body, 1);
      return normBody === term.body ? term : { ...term, body: normBody };
    }
    case 'Sort':
    case 'Pi':
    case 'Lam':
    case 'Sigma':
    case 'Pair':
    case 'Unit':
    case 'Star':
    case 'Ind':
    case 'Con':
    case 'Elim':
    case 'ExprType':
    case 'Splice':
      return term;
  }
}

// ============================================================================
// Typed Definitional Equality ([KERN-EQ-001], [TYPE-IRR-001], η for Π/Σ/1)
// ============================================================================

function compareNeutral(state: CheckerState, ctx: KCtx, a: KTerm, b: KTerm): KTerm | null {
  const aW = whnfInternal(state, ctx, a);
  const bW = whnfInternal(state, ctx, b);

  if (aW.kind !== bW.kind) return null;

  switch (aW.kind) {
    case 'Var': {
      const bv = bW as typeof aW;
      if (aW.index !== bv.index) return null;
      return lookupCtxType(ctx, aW.index) ?? null;
    }
    case 'Const': {
      const bc = bW as typeof aW;
      if (aW.name !== bc.name || aW.levels.length !== bc.levels.length) return null;
      for (let i = 0; i < aW.levels.length; i++) {
        if (!entailsLevelEq(state.univ, aW.levels[i], bc.levels[i], aW.span)) {
          return null;
        }
      }
      return instantiateConstType(state, aW);
    }
    case 'Ind': {
      const bi = bW as typeof aW;
      if (aW.name !== bi.name || aW.levels.length !== bi.levels.length) return null;
      for (let i = 0; i < aW.levels.length; i++) {
        if (!entailsLevelEq(state.univ, aW.levels[i], bi.levels[i], aW.span)) return null;
      }
      return instantiateIndType(state, aW);
    }
    case 'Con': {
      const bc = bW as typeof aW;
      if (
        aW.indName !== bc.indName ||
        aW.conName !== bc.conName ||
        aW.levels.length !== bc.levels.length
      ) {
        return null;
      }
      for (let i = 0; i < aW.levels.length; i++) {
        if (!entailsLevelEq(state.univ, aW.levels[i], bc.levels[i], aW.span)) return null;
      }
      return instantiateConType(state, aW);
    }
    case 'Elim': {
      const be = bW as typeof aW;
      if (
        aW.blockName !== be.blockName ||
        aW.memberIndex !== be.memberIndex ||
        aW.levels.length !== be.levels.length ||
        !entailsSortEq(state.univ, aW.motiveSort, be.motiveSort, aW.span)
      ) {
        return null;
      }
      for (let i = 0; i < aW.levels.length; i++) {
        if (!entailsLevelEq(state.univ, aW.levels[i], be.levels[i], aW.span)) return null;
      }
      return instantiateElimType(state, aW);
    }
    case 'App': {
      const ba = bW as typeof aW;
      const fnType = compareNeutral(state, ctx, aW.fn, ba.fn);
      if (!fnType) return null;
      const pi = whnfInternal(state, ctx, fnType);
      if (pi.kind !== 'Pi') return null;
      if (!checkDefEqInternal(state, ctx, aW.arg, ba.arg, pi.domain)) return null;
      return instTerm(aW.arg, pi.codomain);
    }
    case 'Fst': {
      const bf = bW as typeof aW;
      const pType = compareNeutral(state, ctx, aW.pair, bf.pair);
      if (!pType) return null;
      const sig = whnfInternal(state, ctx, pType);
      if (sig.kind !== 'Sigma') return null;
      return sig.firstType;
    }
    case 'Snd': {
      const bs = bW as typeof aW;
      const pType = compareNeutral(state, ctx, aW.pair, bs.pair);
      if (!pType) return null;
      const sig = whnfInternal(state, ctx, pType);
      if (sig.kind !== 'Sigma') return null;
      return instTerm(kFst(aW.pair), sig.secondType);
    }
    default:
      return null;
  }
}

function checkDefEqInternal(
  state: CheckerState,
  ctx: KCtx,
  t: KTerm,
  u: KTerm,
  expectedType: KTerm,
): boolean {
  consumeFuel(state, t.span ?? u.span);

  // 1. [TYPE-IRR-001]: Any two well-typed proofs of `P : Prop` are definitionally equal.
  const tySort = inferSortInternal(state, ctx, expectedType);
  if (tySort.kind === 'Prop') {
    return true;
  }

  // 2. Type-directed η rules for `1`, `Π`, and `Σ` ([KERN-EQ-001]).
  const tyW = whnfInternal(state, ctx, expectedType);
  if (tyW.kind === 'Unit') {
    return true;
  }
  if (tyW.kind === 'Pi') {
    const extCtx = extendAssum(ctx, tyW.domain, tyW.paramName);
    const lhsApp = kApp(shiftTerm(1, t), kVar(0), t.span);
    const rhsApp = kApp(shiftTerm(1, u), kVar(0), u.span);
    return checkDefEqInternal(state, extCtx, lhsApp, rhsApp, tyW.codomain);
  }
  if (tyW.kind === 'Sigma') {
    if (!checkDefEqInternal(state, ctx, kFst(t, t.span), kFst(u, u.span), tyW.firstType)) {
      return false;
    }
    const sndTy = instTerm(kFst(t, t.span), tyW.secondType);
    return checkDefEqInternal(state, ctx, kSnd(t, t.span), kSnd(u, u.span), sndTy);
  }

  // 3. Fast syntactic reflexivity before WHNF unfolding.
  if (alphaEqual(t, u)) return true;

  // 4. Reduce both sides to WHNF (β, fstβ, sndβ, ζ, δ, ι, ι_nest, quote-splice).
  const tW = whnfInternal(state, ctx, t);
  const uW = whnfInternal(state, ctx, u);

  if (alphaEqual(tW, uW)) return true;
  if (tW.kind !== uW.kind) return false;

  switch (tW.kind) {
    case 'Sort':
      return entailsSortEq(state.univ, tW.sort, (uW as typeof tW).sort, tW.span);
    case 'Pi': {
      const pu = uW as typeof tW;
      const sA1 = inferSortInternal(state, ctx, tW.domain);
      const sA2 = inferSortInternal(state, ctx, pu.domain);
      const cA = commonTypeSort(sA1, sA2);
      if (!cA) return false;
      if (!checkDefEqInternal(state, ctx, tW.domain, pu.domain, kSort(cA))) return false;
      const extCtx = extendAssum(ctx, tW.domain, tW.paramName);
      const sB1 = inferSortInternal(state, extCtx, tW.codomain);
      const sB2 = inferSortInternal(state, extCtx, pu.codomain);
      const cB = commonTypeSort(sB1, sB2);
      if (!cB) return false;
      return checkDefEqInternal(state, extCtx, tW.codomain, pu.codomain, kSort(cB));
    }
    case 'Sigma': {
      const su = uW as typeof tW;
      const sA1 = inferSortInternal(state, ctx, tW.firstType);
      const sA2 = inferSortInternal(state, ctx, su.firstType);
      const cA = commonTypeSort(sA1, sA2);
      if (!cA) return false;
      if (!checkDefEqInternal(state, ctx, tW.firstType, su.firstType, kSort(cA))) return false;
      const extCtx = extendAssum(ctx, tW.firstType, tW.paramName);
      const sB1 = inferSortInternal(state, extCtx, tW.secondType);
      const sB2 = inferSortInternal(state, extCtx, su.secondType);
      const cB = commonTypeSort(sB1, sB2);
      if (!cB) return false;
      return checkDefEqInternal(state, extCtx, tW.secondType, su.secondType, kSort(cB));
    }
    case 'Unit':
    case 'Star':
      return true;
    case 'ExprType': {
      const eu = uW as typeof tW;
      const s1 = inferSortInternal(state, ctx, tW.inner);
      const s2 = inferSortInternal(state, ctx, eu.inner);
      const cS = commonTypeSort(s1, s2);
      if (!cS) return false;
      return checkDefEqInternal(state, ctx, tW.inner, eu.inner, kSort(cS));
    }
    case 'Quote':
      return compareQuoteBodies(state, ctx, tW.body, (uW as typeof tW).body, 1);
    case 'Var':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
    case 'App':
    case 'Fst':
    case 'Snd':
      return compareNeutral(state, ctx, tW, uW) !== null;
    case 'Lam':
    case 'Pair':
    case 'Let':
    case 'Splice':
      return false;
  }
}

// ============================================================================
// [KERN-CUM-001]: Cumulativity (`Sub`)
// ============================================================================

function checkSubInternal(state: CheckerState, ctx: KCtx, a: KTerm, b: KTerm): boolean {
  consumeFuel(state, a.span ?? b.span);

  const aW = whnfInternal(state, ctx, a);
  const bW = whnfInternal(state, ctx, b);

  if (aW.kind === 'Sort' && bW.kind === 'Sort') {
    if (aW.sort.kind === 'Prop' && bW.sort.kind === 'Prop') return true;
    if (aW.sort.kind !== bW.sort.kind) return false;
    return entailsLevelLeq(
      state.univ,
      (aW.sort as KTypeSort).level,
      (bW.sort as KTypeSort).level,
      false,
      aW.span,
    );
  }

  if (aW.kind === 'Pi' && bW.kind === 'Pi') {
    const sA1 = inferSortInternal(state, ctx, aW.domain);
    const sA2 = inferSortInternal(state, ctx, bW.domain);
    const cA = commonTypeSort(sA1, sA2);
    if (!cA) return false;
    if (!checkDefEqInternal(state, ctx, aW.domain, bW.domain, kSort(cA))) return false;
    return checkSubInternal(
      state,
      extendAssum(ctx, aW.domain, aW.paramName),
      aW.codomain,
      bW.codomain,
    );
  }

  if (aW.kind === 'Sigma' && bW.kind === 'Sigma') {
    if (!checkSubInternal(state, ctx, aW.firstType, bW.firstType)) return false;
    return checkSubInternal(
      state,
      extendAssum(ctx, aW.firstType, aW.paramName),
      aW.secondType,
      bW.secondType,
    );
  }

  const s1 = inferSortInternal(state, ctx, aW);
  const s2 = inferSortInternal(state, ctx, bW);
  const cS = commonTypeSort(s1, s2);
  if (!cS) return false;
  return checkDefEqInternal(state, ctx, aW, bW, kSort(cS));
}

// ============================================================================
// Bidirectional Typing Rules (Ch. 24 & Kernel.lean `HasType`)
// ============================================================================

function instantiateConstType(state: CheckerState, c: Extract<KTerm, { kind: 'Const' }>): KTerm {
  if (isForbiddenRealOpName(c.name)) {
    throw new DeduktDiagnosticError(
      'E6003',
      spanOf(c.span),
      `[NUM-REAL-008] representation-dependent Real operation '${c.name}' is not admissible in the kernel`,
    );
  }

  const decl = state.env.constants.get(c.name);
  if (!decl) {
    throw new DeduktDiagnosticError(
      'E6003',
      spanOf(c.span),
      `unknown kernel constant '${c.name}'`,
    );
  }

  checkNoForbiddenRealOps(state.env, c);
  const levelMap = verifyLevelInstantiation(
    state.univ,
    c.name,
    decl.levelParams,
    decl.constraints,
    c.levels,
    c.span,
  );
  return substTermLevels(decl.type, levelMap);
}

function instantiateIndType(state: CheckerState, ind: Extract<KTerm, { kind: 'Ind' }>): KTerm {
  const entry = state.env.familyToBlock.get(ind.name);
  if (!entry) {
    throw new DeduktDiagnosticError(
      'E6003',
      spanOf(ind.span),
      `unknown inductive family '${ind.name}'`,
    );
  }
  const block = state.env.inductives.get(entry.blockName)!;
  const fam = block.decl.families[entry.familyIndex];
  verifyLevelInstantiation(
    state.univ,
    ind.name,
    block.decl.levelParams,
    block.decl.constraints,
    ind.levels,
    ind.span,
  );
  return buildFamilyType(block.decl, fam, ind.levels);
}

function instantiateConType(state: CheckerState, conTerm: Extract<KTerm, { kind: 'Con' }>): KTerm {
  const conKey = `${conTerm.indName}.${conTerm.conName}`;
  const entry = state.env.conToBlock.get(conKey);
  if (!entry) {
    throw new DeduktDiagnosticError(
      'E6003',
      spanOf(conTerm.span),
      `unknown inductive constructor '${conKey}'`,
    );
  }
  const block = state.env.inductives.get(entry.blockName)!;
  const con = block.decl.constructors[entry.conIndex];
  verifyLevelInstantiation(
    state.univ,
    conKey,
    block.decl.levelParams,
    block.decl.constraints,
    conTerm.levels,
    conTerm.span,
  );
  return buildConstructorType(block.decl, con, conTerm.levels);
}

function instantiateElimType(state: CheckerState, elimTerm: Extract<KTerm, { kind: 'Elim' }>): KTerm {
  const block = state.env.inductives.get(elimTerm.blockName);
  if (!block) {
    throw new DeduktDiagnosticError(
      'E6003',
      spanOf(elimTerm.span),
      `unknown inductive block '${elimTerm.blockName}' in eliminator`,
    );
  }
  if (elimTerm.memberIndex < 0 || elimTerm.memberIndex >= block.members.length) {
    throw new DeduktDiagnosticError(
      'E6003',
      spanOf(elimTerm.span),
      `eliminator member index ${elimTerm.memberIndex} out of range for block '${elimTerm.blockName}' (size ${block.members.length})`,
    );
  }
  if (elimTerm.motiveSort.kind === 'Type') {
    checkLevelDeclared(state.univ, elimTerm.motiveSort.level, elimTerm.span);
  }
  checkEliminationAllowed(block, elimTerm.motiveSort, elimTerm.span);
  verifyLevelInstantiation(
    state.univ,
    `elim_${elimTerm.blockName}`,
    block.decl.levelParams,
    block.decl.constraints,
    elimTerm.levels,
    elimTerm.span,
  );
  return buildEliminatorType(block, elimTerm.memberIndex, elimTerm.levels, elimTerm.motiveSort);
}

function inferSortInternal(state: CheckerState, ctx: KCtx, typeTerm: KTerm): KSort {
  const ty = inferTypeInternal(state, ctx, typeTerm);
  const tyW = whnfInternal(state, ctx, ty);
  if (tyW.kind !== 'Sort') {
    throw new DeduktDiagnosticError(
      'E4002',
      spanOf(typeTerm.span),
      `expected a type (Sort), but '${formatKTerm(typeTerm)}' has type '${formatKTerm(tyW)}'`,
    );
  }
  return tyW.sort;
}

function checkTypeInternal(state: CheckerState, ctx: KCtx, term: KTerm, expected: KTerm): void {
  inferSortInternal(state, ctx, expected);
  const actual = inferTypeInternal(state, ctx, term);
  if (!checkSubInternal(state, ctx, actual, expected)) {
    throw new DeduktDiagnosticError(
      'E4002',
      spanOf(term.span),
      `type mismatch: term '${formatKTerm(term)}' has type '${formatKTerm(actual)}', expected '${formatKTerm(expected)}'`,
    );
  }
}

function inferTypeInternal(state: CheckerState, ctx: KCtx, term: KTerm): KTerm {
  consumeFuel(state, term.span);

  switch (term.kind) {
    case 'Var': {
      const ty = lookupCtxType(ctx, term.index);
      if (!ty) {
        throw new DeduktDiagnosticError(
          'E6003',
          spanOf(term.span),
          `unbound de Bruijn variable #${term.index} in context of length ${ctx.length}`,
        );
      }
      return ty;
    }

    case 'Sort': {
      if (term.sort.kind === 'Type') {
        checkLevelDeclared(state.univ, term.sort.level, term.span);
      }
      return kSort(axiomSort(term.sort), term.span);
    }

    case 'Pi': {
      const s1 = inferSortInternal(state, ctx, term.domain);
      const s2 = inferSortInternal(
        state,
        extendAssum(ctx, term.domain, term.paramName),
        term.codomain,
      );
      return kSort(sortOfPi(s1, s2), term.span);
    }

    case 'Lam': {
      const s1 = inferSortInternal(state, ctx, term.domain);
      const extCtx = extendAssum(ctx, term.domain, term.paramName);
      const bodyType = inferTypeInternal(state, extCtx, term.body);
      const s2 = inferSortInternal(state, extCtx, bodyType);
      sortOfPi(s1, s2);
      return {
        kind: 'Pi',
        paramName: term.paramName,
        domain: term.domain,
        codomain: bodyType,
        span: term.span,
      };
    }

    case 'App': {
      const fnType = whnfInternal(state, ctx, inferTypeInternal(state, ctx, term.fn));
      if (fnType.kind !== 'Pi') {
        throw new DeduktDiagnosticError(
          'E4002',
          spanOf(term.span),
          `cannot apply non-function term '${formatKTerm(term.fn)}' of type '${formatKTerm(fnType)}'`,
        );
      }
      checkTypeInternal(state, ctx, term.arg, fnType.domain);
      return instTerm(term.arg, fnType.codomain);
    }

    case 'Let': {
      inferSortInternal(state, ctx, term.type);
      checkTypeInternal(state, ctx, term.value, term.type);
      const extCtx = extendDef(ctx, term.type, term.value, term.name);
      const bodyType = inferTypeInternal(state, extCtx, term.body);
      return instTerm(term.value, bodyType);
    }

    case 'Sigma': {
      const s1 = inferSortInternal(state, ctx, term.firstType);
      const s2 = inferSortInternal(
        state,
        extendAssum(ctx, term.firstType, term.paramName),
        term.secondType,
      );
      return kSort(sortOfSigma(s1, s2), term.span);
    }

    case 'Pair': {
      inferSortInternal(state, ctx, term.sigmaType);
      const sigW = whnfInternal(state, ctx, term.sigmaType);
      if (sigW.kind !== 'Sigma') {
        throw new DeduktDiagnosticError(
          'E4002',
          spanOf(term.span),
          `pair annotation '${formatKTerm(term.sigmaType)}' is not a Sigma type`,
        );
      }
      checkTypeInternal(state, ctx, term.first, sigW.firstType);
      const expectedSecondType = instTerm(term.first, sigW.secondType);
      checkTypeInternal(state, ctx, term.second, expectedSecondType);
      return term.sigmaType;
    }

    case 'Fst': {
      const pType = whnfInternal(state, ctx, inferTypeInternal(state, ctx, term.pair));
      if (pType.kind !== 'Sigma') {
        throw new DeduktDiagnosticError(
          'E4002',
          spanOf(term.span),
          `cannot project π1 from non-Sigma term '${formatKTerm(term.pair)}' of type '${formatKTerm(pType)}'`,
        );
      }
      return pType.firstType;
    }

    case 'Snd': {
      const pType = whnfInternal(state, ctx, inferTypeInternal(state, ctx, term.pair));
      if (pType.kind !== 'Sigma') {
        throw new DeduktDiagnosticError(
          'E4002',
          spanOf(term.span),
          `cannot project π2 from non-Sigma term '${formatKTerm(term.pair)}' of type '${formatKTerm(pType)}'`,
        );
      }
      return instTerm(kFst(term.pair, term.span), pType.secondType);
    }

    case 'Unit':
      return kSort(kTypeSort(K_LZERO), term.span);

    case 'Star':
      return { kind: 'Unit', span: term.span };

    case 'Const':
      return instantiateConstType(state, term);

    case 'Ind':
      return instantiateIndType(state, term);

    case 'Con':
      return instantiateConType(state, term);

    case 'Elim':
      return instantiateElimType(state, term);

    case 'ExprType': {
      const s = inferSortInternal(state, ctx, term.inner);
      if (s.kind !== 'Type') {
        throw new DeduktDiagnosticError(
          'E4002',
          spanOf(term.span),
          `Expr<A> requires A : Type<ℓ>, got '${formatKTerm(term.inner)}' : ${formatKSort(s)}`,
        );
      }
      return kSort(s, term.span);
    }

    case 'Quote': {
      const splices: CollectedSplice[] = [];
      checkQuoteCaptureAndCollectSplices(term.body, 0, 1, splices);

      const holeTypes: KTerm[] = [];
      for (const sp of splices) {
        const mTy = whnfInternal(state, ctx, inferTypeInternal(state, ctx, sp.expr));
        if (mTy.kind !== 'ExprType') {
          throw new DeduktDiagnosticError(
            'E4002',
            spanOf(sp.span ?? term.span),
            `[KERN-QUOTE-002] spliced term must have type Expr<A> (no implicit lifting), got '${formatKTerm(mTy)}'`,
          );
        }
        holeTypes.push(mTy.inner);
      }

      let quoteCtx: KCtx = ctx;
      for (let i = 0; i < holeTypes.length; i++) {
        quoteCtx = extendAssum(quoteCtx, shiftTerm(i, holeTypes[i]), `$hole${i}`);
      }
      const qWithHoles = replaceSplicesWithHoles(term.body, 0, 1, holeTypes.length, { next: 0 });
      const rawBodyType = inferTypeInternal(state, quoteCtx, qWithHoles);

      let resultType = rawBodyType;
      const k = holeTypes.length;
      if (k > 0) {
        const escapes = (): boolean => {
          for (let j = 0; j < k; j++) {
            if (hasFreeVar(resultType, j)) return true;
          }
          return false;
        };
        if (escapes()) {
          resultType = whnfInternal(state, quoteCtx, resultType);
        }
        if (escapes()) {
          throw new DeduktDiagnosticError(
            'E6003',
            spanOf(term.span),
            `[KERN-QUOTE-002] quotation result type '${formatKTerm(resultType)}' escapes splice hole scope`,
          );
        }
        resultType = shiftTerm(-k, resultType);
      }

      const resSort = inferSortInternal(state, ctx, resultType);
      if (resSort.kind !== 'Type') {
        throw new DeduktDiagnosticError(
          'E4002',
          spanOf(term.span),
          `quoted term must have type in Type<ℓ>, got '${formatKTerm(resultType)}' : ${formatKSort(resSort)}`,
        );
      }
      return { kind: 'ExprType', inner: resultType, span: term.span };
    }

    case 'Splice':
      throw new DeduktDiagnosticError(
        'E4045',
        spanOf(term.span),
        `splice outside a quotation`,
      );
  }
}

// ============================================================================
// Public Kernel API (WfCtx, Typing, Conversion, Cumulativity, Env Declaration)
// ============================================================================

export function checkWfCtx(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  options: KernelCheckOptions = {},
): void {
  const state = makeState(env, univ, options);
  let prefix: KCtx = [];
  for (let i = ctx.length - 1; i >= 0; i--) {
    const entry = ctx[i];
    inferSortInternal(state, prefix, entry.type);
    if (entry.kind === 'Def') {
      checkTypeInternal(state, prefix, entry.value, entry.type);
      prefix = extendDef(prefix, entry.type, entry.value, entry.name);
    } else {
      prefix = extendAssum(prefix, entry.type, entry.name);
    }
  }
}

export function declareConstant(
  env: KernelEnv,
  decl: KConstDecl,
  options: KernelCheckOptions = {},
): KernelEnv {
  if (isForbiddenRealOpName(decl.name)) {
    throw new DeduktDiagnosticError(
      'E6003',
      spanOf(decl.span),
      `[NUM-REAL-008] cannot declare representation-dependent Real operation '${decl.name}' in kernel environment`,
    );
  }
  if (env.constants.has(decl.name) || env.familyToBlock.has(decl.name)) {
    throw new DeduktDiagnosticError(
      'E3001',
      spanOf(decl.span),
      `duplicate kernel constant '${decl.name}'`,
    );
  }

  checkNoForbiddenRealOps(env, decl.type);
  if (decl.value) {
    checkNoForbiddenRealOps(env, decl.value);
  }

  const univ = buildUniverseContext(decl.levelParams, decl.constraints);
  const state = makeState(env, univ, options);

  inferSortInternal(state, [], decl.type);
  if (decl.value !== undefined) {
    checkTypeInternal(state, [], decl.value, decl.type);
  }

  const nextConstants = new Map(env.constants);
  nextConstants.set(decl.name, decl);
  return {
    constants: nextConstants,
    inductives: env.inductives,
    familyToBlock: env.familyToBlock,
    conToBlock: env.conToBlock,
  };
}

/**
 * Independently verifies and registers an inductive block in `Σ_g` (Ch. 24.6:
 * `[KERN-IND-001..003]`, `[KERN-POS-001]`, `[KERN-ELIM-001..002]`, `[KERN-NEST-001..005]`).
 */
export function declareInductiveBlock(
  env: KernelEnv,
  decl: KIndBlockDecl,
  options: KernelCheckOptions = {},
): KernelEnv {
  const univ = buildUniverseContext(decl.levelParams, decl.constraints);
  const hooks: InductiveCheckHooks = {
    whnf: (e, c, t) => whnfInternal(makeState(e, univ, options), c, t),
    inferSort: (e, c, t) => inferSortInternal(makeState(e, univ, options), c, t),
    checkType: (e, c, t, exp) => checkTypeInternal(makeState(e, univ, options), c, t, exp),
    checkLevelDeclared: (l, s) => checkLevelDeclared(univ, l, s),
    entailsLevelLeq: (l, r, st, s) => entailsLevelLeq(univ, l, r, st ?? false, s),
    checkNoForbiddenRealOps: (e, t) => checkNoForbiddenRealOps(e, t),
  };

  const compiled = compileInductiveBlock(env, decl, hooks);

  const nextInductives = new Map(env.inductives);
  nextInductives.set(decl.name, compiled);

  const nextFamilyToBlock = new Map(env.familyToBlock);
  for (let j = 0; j < decl.families.length; j++) {
    nextFamilyToBlock.set(decl.families[j].name, { blockName: decl.name, familyIndex: j });
  }

  const nextConToBlock = new Map(env.conToBlock);
  for (let i = 0; i < decl.constructors.length; i++) {
    const con = decl.constructors[i];
    nextConToBlock.set(`${con.familyName}.${con.name}`, {
      blockName: decl.name,
      familyName: con.familyName,
      conIndex: i,
    });
  }

  return {
    constants: env.constants,
    inductives: nextInductives,
    familyToBlock: nextFamilyToBlock,
    conToBlock: nextConToBlock,
  };
}

export function inferType(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  term: KTerm,
  options: KernelCheckOptions = {},
): KTerm {
  checkWfCtx(env, univ, ctx, options);
  const state = makeState(env, univ, options);
  return inferTypeInternal(state, ctx, term);
}

export function checkType(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  term: KTerm,
  expected: KTerm,
  options: KernelCheckOptions = {},
): void {
  checkWfCtx(env, univ, ctx, options);
  const state = makeState(env, univ, options);
  checkTypeInternal(state, ctx, term, expected);
}

export function whnf(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  term: KTerm,
  options: KernelCheckOptions = {},
): KTerm {
  checkWfCtx(env, univ, ctx, options);
  const state = makeState(env, univ, options);
  return whnfInternal(state, ctx, term);
}

export function checkDefEq(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  lhs: KTerm,
  rhs: KTerm,
  expectedType: KTerm,
  options: KernelCheckOptions = {},
): boolean {
  checkWfCtx(env, univ, ctx, options);
  const state = makeState(env, univ, options);
  checkTypeInternal(state, ctx, lhs, expectedType);
  checkTypeInternal(state, ctx, rhs, expectedType);
  return checkDefEqInternal(state, ctx, lhs, rhs, expectedType);
}

export function checkSub(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  sub: KTerm,
  sup: KTerm,
  options: KernelCheckOptions = {},
): boolean {
  checkWfCtx(env, univ, ctx, options);
  const state = makeState(env, univ, options);
  inferSortInternal(state, ctx, sub);
  inferSortInternal(state, ctx, sup);
  return checkSubInternal(state, ctx, sub, sup);
}

export function checkCongLam(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  domain: KTerm,
  body1: KTerm,
  body2: KTerm,
  codomain: KTerm,
  options: KernelCheckOptions = {},
): boolean {
  checkWfCtx(env, univ, ctx, options);
  const state = makeState(env, univ, options);
  inferSortInternal(state, ctx, domain);
  const extCtx = extendAssum(ctx, domain);
  checkTypeInternal(state, extCtx, body1, codomain);
  checkTypeInternal(state, extCtx, body2, codomain);
  return checkDefEqInternal(state, extCtx, body1, body2, codomain);
}

export function checkCongPair(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  firstType: KTerm,
  secondType: KTerm,
  t1: KTerm,
  t2: KTerm,
  u1: KTerm,
  u2: KTerm,
  options: KernelCheckOptions = {},
): boolean {
  checkWfCtx(env, univ, ctx, options);
  const state = makeState(env, univ, options);
  inferSortInternal(state, ctx, firstType);
  inferSortInternal(state, extendAssum(ctx, firstType), secondType);
  checkTypeInternal(state, ctx, t1, firstType);
  checkTypeInternal(state, ctx, t2, firstType);
  if (!checkDefEqInternal(state, ctx, t1, t2, firstType)) return false;
  const secondAtT1 = instTerm(t1, secondType);
  const secondAtT2 = instTerm(t2, secondType);
  checkTypeInternal(state, ctx, u1, secondAtT1);
  checkTypeInternal(state, ctx, u2, secondAtT2);
  return checkDefEqInternal(state, ctx, u1, u2, secondAtT1);
}
