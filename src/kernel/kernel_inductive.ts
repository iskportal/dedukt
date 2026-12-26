import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { K_LZERO, K_PROP, alphaEqual, collectIndNames, extendAssum, formatKLevel, formatKTerm, hasFreeVar, instMany, kApp, kApps, kArrow, kCon, kElim, kInd, kLVar, kPi, kProp, kSort, kType, kTypeSort, kVar, renameTerm, shiftTerm, sortLevel, substSort, substTerm, substTermLevels, unwindApp, wrapLamTelescope, wrapPiTelescope, type KClosureMember, type KCompiledIndBlock, type KCompiledMemberCon, type KCtx, type KElim, type KIndBlockDecl, type KIndConDecl, type KIndFamilyDecl, type KLevel, type KParamBinder, type KRecArgSpec, type KSort, type KTerm, type KernelEnv } from './index.ts';
import type { InductiveCheckHooks } from './InductiveCheckHooks.ts';

const DEFAULT_SPAN: SourceSpan = { line: 1, col: 1, endLine: 1, endCol: 1 };

const MAX_NESTED_CLOSURE = 32;

function spanOf(span?: SourceSpan): SourceSpan {
  return span ?? DEFAULT_SPAN;
}

// ============================================================================
// Family & Constructor Type Builders (Ch. 24.6.1)
// ============================================================================

/**
 * `I_j : Π Δ_P. Π Δ_j. s_j` (Ch. 24.6.1 line 1643).
 */
export function buildFamilyType(
  decl: KIndBlockDecl,
  family: KIndFamilyDecl,
  levelArgs?: readonly KLevel[],
): KTerm {
  const inner = wrapPiTelescope(family.indices, kSort(family.sort, family.span));
  const full = wrapPiTelescope(decl.params, inner);
  if (!levelArgs) return full;
  const levelMap = new Map<string, KLevel>();
  for (let i = 0; i < decl.levelParams.length; i++) {
    levelMap.set(decl.levelParams[i], levelArgs[i]);
  }
  return substTermLevels(full, levelMap);
}

/**
 * `c_i : Π Δ_P. Π (a_1:B_1)...(a_m:B_m). I_{j_i} dom(Δ_P) \bar t_i` (Ch. 24.6.1 line 1644).
 */
export function buildConstructorType(
  decl: KIndBlockDecl,
  con: KIndConDecl,
  levelArgs?: readonly KLevel[],
): KTerm {
  const P = decl.params.length;
  const A = con.args.length;
  const selfLevels = decl.levelParams.map(kLVar);
  const paramVars: KTerm[] = [];
  for (let p = 0; p < P; p++) {
    paramVars.push(kVar(A + (P - 1 - p)));
  }
  const ret = kApps(kInd(con.familyName, selfLevels, con.span), ...paramVars, ...con.resultIndices);
  const withArgs = wrapPiTelescope(con.args, ret);
  const full = wrapPiTelescope(decl.params, withArgs);
  if (!levelArgs) return full;
  const levelMap = new Map<string, KLevel>();
  for (let i = 0; i < decl.levelParams.length; i++) {
    levelMap.set(decl.levelParams[i], levelArgs[i]);
  }
  return substTermLevels(full, levelMap);
}

// ============================================================================
// [KERN-POS-001]: Strict Positivity & Parameter Positivity Analysis
// ============================================================================

function intersects(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  for (const x of a) {
    if (b.has(x)) return true;
  }
  return false;
}

/**
 * Checks `[KERN-POS-001]` strict positivity `SP(B)` of a constructor argument type `B`
 * in the inductive families `targetInds` (under `paramCount` parameters and `depthAboveParams`
 * additional binders: earlier constructor args + any enclosing `Π`/`Σ` binders).
 *
 * Throws `E6001` on any non-strictly-positive occurrence.
 */
export function checkStrictPositivity(
  env: KernelEnv,
  whnfFn: (ctx: KCtx, t: KTerm) => KTerm,
  ctx: KCtx,
  typeTerm: KTerm,
  targetInds: ReadonlySet<string>,
  paramCount: number,
  depthAboveParams: number,
  span?: SourceSpan,
): void {
  const b = whnfFn(ctx, typeTerm);
  const indsInB = collectIndNames(b);
  if (!intersects(indsInB, targetInds)) {
    return; // Rule 1: Ī ∩ FV(B) = ∅
  }

  // Rule 3: Π y : C. D  =>  Ī ∩ FV(C) = ∅  ∧  SP(D)
  if (b.kind === 'Pi') {
    if (intersects(collectIndNames(b.domain), targetInds)) {
      throw new DeduktDiagnosticError(
        'E6001',
        spanOf(b.domain.span ?? span),
        `[KERN-POS-001] strict positivity violation: inductive family occurs to the left of an arrow in '${formatKTerm(b)}'`,
      );
    }
    checkStrictPositivity(
      env,
      whnfFn,
      extendAssum(ctx, b.domain, b.paramName),
      b.codomain,
      targetInds,
      paramCount,
      depthAboveParams + 1,
      span,
    );
    return;
  }

  // Rule 4: Σ x : A. D  =>  SP(A)  ∧  SP(D)
  if (b.kind === 'Sigma') {
    checkStrictPositivity(
      env,
      whnfFn,
      ctx,
      b.firstType,
      targetInds,
      paramCount,
      depthAboveParams,
      span,
    );
    checkStrictPositivity(
      env,
      whnfFn,
      extendAssum(ctx, b.firstType, b.paramName),
      b.secondType,
      targetInds,
      paramCount,
      depthAboveParams + 1,
      span,
    );
    return;
  }

  // Rule 2 & Rule 5: Application spine headed by an inductive family `I_j` or `G`
  const { head, args } = unwindApp(b);
  if (head.kind === 'Ind') {
    // Rule 2: `I_j \bar p \bar t` where `I_j ∈ targetInds`
    if (targetInds.has(head.name)) {
      if (args.length < paramCount) {
        throw new DeduktDiagnosticError(
          'E6001',
          spanOf(b.span ?? span),
          `[KERN-POS-001] recursive occurrence of '${head.name}' missing parameter arguments`,
        );
      }
      // Parameters `\bar p` MUST be exactly `dom(Δ_P)` (uniform parameters).
      for (let p = 0; p < paramCount; p++) {
        const expectedIdx = depthAboveParams + (paramCount - 1 - p);
        const argW = whnfFn(ctx, args[p]);
        if (argW.kind !== 'Var' || argW.index !== expectedIdx) {
          throw new DeduktDiagnosticError(
            'E6001',
            spanOf(args[p].span ?? span),
            `[KERN-POS-001] non-uniform recursive parameter in '${formatKTerm(b)}' (expected parameter #${expectedIdx})`,
          );
        }
      }
      // Indices `\bar t` MUST NOT mention any family in `targetInds`.
      for (let idx = paramCount; idx < args.length; idx++) {
        if (intersects(collectIndNames(args[idx]), targetInds)) {
          throw new DeduktDiagnosticError(
            'E6001',
            spanOf(args[idx].span ?? span),
            `[KERN-POS-001] inductive family occurs inside index argument '${formatKTerm(args[idx])}'`,
          );
        }
      }
      return;
    }

    // Rule 5: `G \bar C \bar t` where `G` is a previously declared inductive family
    const gEntry = env.familyToBlock.get(head.name);
    if (gEntry) {
      const gBlock = env.inductives.get(gEntry.blockName)!;
      const gParamCount = gBlock.decl.params.length;
      if (args.length < gParamCount) {
        throw new DeduktDiagnosticError(
          'E6001',
          spanOf(b.span ?? span),
          `[KERN-POS-001] nested inductive '${head.name}' missing parameter arguments`,
        );
      }
      // Indices `\bar t` of `G` MUST NOT mention `targetInds`.
      for (let idx = gParamCount; idx < args.length; idx++) {
        if (intersects(collectIndNames(args[idx]), targetInds)) {
          throw new DeduktDiagnosticError(
            'E6001',
            spanOf(args[idx].span ?? span),
            `[KERN-POS-001] inductive family occurs inside index argument of nested '${head.name}'`,
          );
        }
      }
      // Every parameter `C_k` mentioning `targetInds` MUST have `PosParams(G)[k]` and `SP(C_k)`.
      for (let k = 0; k < gParamCount; k++) {
        if (intersects(collectIndNames(args[k]), targetInds)) {
          if (!gBlock.positiveParams[k]) {
            throw new DeduktDiagnosticError(
              'E6001',
              spanOf(args[k].span ?? span),
              `[KERN-POS-001] nested occurrence in non-positive parameter #${k} of '${head.name}'`,
            );
          }
          checkStrictPositivity(
            env,
            whnfFn,
            ctx,
            args[k],
            targetInds,
            paramCount,
            depthAboveParams,
            span,
          );
        }
      }
      return;
    }
  }

  throw new DeduktDiagnosticError(
    'E6001',
    spanOf(b.span ?? span),
    `[KERN-POS-001] strict positivity violation in '${formatKTerm(b)}'`,
  );
}

/**
 * Checks whether a parameter variable at de Bruijn index `paramVarIdx` occurs ONLY in
 * strictly positive positions within `term` (used to compute `PosParams(G)` for [KERN-POS-001]).
 */
function isVarStrictlyPositiveIn(
  env: KernelEnv,
  whnfFn: (ctx: KCtx, t: KTerm) => KTerm,
  ctx: KCtx,
  term: KTerm,
  paramVarIdx: number,
): boolean {
  const t = whnfFn(ctx, term);
  if (!hasFreeVar(t, paramVarIdx)) return true;

  if (t.kind === 'Var') {
    return t.index === paramVarIdx;
  }
  if (t.kind === 'Pi') {
    // Variable may NOT occur in the domain of a Pi.
    if (hasFreeVar(t.domain, paramVarIdx)) return false;
    return isVarStrictlyPositiveIn(
      env,
      whnfFn,
      extendAssum(ctx, t.domain, t.paramName),
      t.codomain,
      paramVarIdx + 1,
    );
  }
  if (t.kind === 'Sigma') {
    return (
      isVarStrictlyPositiveIn(env, whnfFn, ctx, t.firstType, paramVarIdx) &&
      isVarStrictlyPositiveIn(
        env,
        whnfFn,
        extendAssum(ctx, t.firstType, t.paramName),
        t.secondType,
        paramVarIdx + 1,
      )
    );
  }

  const { head, args } = unwindApp(t);
  if (head.kind === 'Ind') {
    const entry = env.familyToBlock.get(head.name);
    if (!entry) {
      // Self-reference within the block being declared: parameter must be in parameter position only.
      return true;
    }
    const gBlock = env.inductives.get(entry.blockName)!;
    const gP = gBlock.decl.params.length;
    for (let idx = gP; idx < args.length; idx++) {
      if (hasFreeVar(args[idx], paramVarIdx)) return false;
    }
    for (let k = 0; k < Math.min(gP, args.length); k++) {
      if (hasFreeVar(args[k], paramVarIdx)) {
        if (!gBlock.positiveParams[k]) return false;
        if (!isVarStrictlyPositiveIn(env, whnfFn, ctx, args[k], paramVarIdx)) return false;
      }
    }
    return true;
  }

  return false;
}

/**
 * Computes `PosParams(block)[p]` for each parameter `p ∈ 0..|Δ_P|-1`.
 */
export function computePositiveParams(
  env: KernelEnv,
  whnfFn: (ctx: KCtx, t: KTerm) => KTerm,
  decl: KIndBlockDecl,
): boolean[] {
  const P = decl.params.length;
  const result: boolean[] = Array.from({ length: P }, () => true);
  if (P === 0) return result;

  let paramCtx: KCtx = [];
  for (const p of decl.params) {
    paramCtx = extendAssum(paramCtx, p.type, p.name);
  }

  for (const con of decl.constructors) {
    let argCtx = paramCtx;
    for (let k = 0; k < con.args.length; k++) {
      const arg = con.args[k];
      for (let p = 0; p < P; p++) {
        if (!result[p]) continue;
        const paramVarIdx = k + (P - 1 - p);
        if (!isVarStrictlyPositiveIn(env, whnfFn, argCtx, arg.type, paramVarIdx)) {
          result[p] = false;
        }
      }
      argCtx = extendAssum(argCtx, arg.type, arg.name);
    }
  }
  return result;
}

// ============================================================================
// [KERN-NEST-001]: Nested Closure N(Ī) & Recursive Argument Analysis
// ============================================================================

/**
 * Substitutes `newParams` (typed under the outer block's `Δ_P`) for an enclosing inductive `G`'s
 * parameters `Δ_P^G` inside a term typed under `Δ_P^G, local_0, ..., local_{localDepth-1}`.
 */
function substEnclosingParams(
  term: KTerm,
  gParamCount: number,
  newParams: readonly KTerm[],
  localDepth: number,
): KTerm {
  return substTerm((n) => {
    if (n < localDepth) return kVar(n);
    const pOffset = n - localDepth;
    if (pOffset < gParamCount) {
      const pIdx = gParamCount - 1 - pOffset;
      return shiftTerm(localDepth, newParams[pIdx]);
    }
    // Any outer reference (shouldn't happen for closed G declarations)
    return kVar(n - gParamCount);
  }, term);
}

/**
 * Collects all nested inductive applications `G \bar C` occurring inside `typeTerm`
 * (possibly under `Π` or `Σ`), where `G ∉ targetInds` and `targetInds ∩ FV(\bar C) ≠ ∅`.
 */
function discoverNestedInstances(
  env: KernelEnv,
  whnfFn: (ctx: KCtx, t: KTerm) => KTerm,
  ctx: KCtx,
  typeTerm: KTerm,
  targetInds: ReadonlySet<string>,
  localDepthAboveParams: number,
  out: { headIndName: string; headLevels: readonly KLevel[]; headParams: readonly KTerm[]; span?: SourceSpan }[],
): void {
  const t = whnfFn(ctx, typeTerm);
  if (!intersects(collectIndNames(t), targetInds)) return;

  if (t.kind === 'Pi') {
    discoverNestedInstances(
      env,
      whnfFn,
      extendAssum(ctx, t.domain, t.paramName),
      t.codomain,
      targetInds,
      localDepthAboveParams + 1,
      out,
    );
    return;
  }
  if (t.kind === 'Sigma') {
    discoverNestedInstances(env, whnfFn, ctx, t.firstType, targetInds, localDepthAboveParams, out);
    discoverNestedInstances(
      env,
      whnfFn,
      extendAssum(ctx, t.firstType, t.paramName),
      t.secondType,
      targetInds,
      localDepthAboveParams + 1,
      out,
    );
    return;
  }

  const { head, args } = unwindApp(t);
  if (head.kind === 'Ind' && !targetInds.has(head.name)) {
    const gEntry = env.familyToBlock.get(head.name);
    if (gEntry) {
      const gBlock = env.inductives.get(gEntry.blockName)!;
      const gP = gBlock.decl.params.length;
      const gParams = args.slice(0, gP);
      if (gParams.some((c) => intersects(collectIndNames(c), targetInds))) {
        // Unshift `gParams` back to `Δ_P` (nested parameter expressions cannot depend on constructor args).
        for (const gp of gParams) {
          for (let d = 0; d < localDepthAboveParams; d++) {
            if (hasFreeVar(gp, d)) {
              throw new DeduktDiagnosticError(
                'E6001',
                spanOf(gp.span),
                `[KERN-NEST-001] nested inductive parameter '${formatKTerm(gp)}' depends on a local constructor argument`,
              );
            }
          }
        }
        const shiftedParams = gParams.map((gp) => shiftTerm(-localDepthAboveParams, gp));
        out.push({
          headIndName: head.name,
          headLevels: head.levels,
          headParams: shiftedParams,
          span: t.span,
        });
      }
    }
  }
}

function memberMatches(
  m: KClosureMember,
  headIndName: string,
  headLevels: readonly KLevel[],
  headParams: readonly KTerm[],
): boolean {
  if (m.headIndName !== headIndName) return false;
  if (m.headLevels.length !== headLevels.length) return false;
  if (m.headParams.length !== headParams.length) return false;
  for (let i = 0; i < headLevels.length; i++) {
    if (!alphaEqual(kType(m.headLevels[i]), kType(headLevels[i]))) return false;
  }
  for (let i = 0; i < headParams.length; i++) {
    if (!alphaEqual(m.headParams[i], headParams[i])) return false;
  }
  return true;
}

/**
 * Inspects a constructor argument `a_k : B_k` (under `Δ_P, a_0..a_{k-1}`) to determine
 * whether it is recursive in any member `J_q ∈ N(I)` (possibly under `Π \bar y : \bar Y`).
 */
function analyzeRecArg(
  whnfFn: (ctx: KCtx, t: KTerm) => KTerm,
  ctx: KCtx,
  argType: KTerm,
  argIndex: number,
  members: readonly KClosureMember[],
): KRecArgSpec | null {
  const binderTypes: KParamBinder[] = [];
  let curCtx = ctx;
  let cur = whnfFn(curCtx, argType);

  while (cur.kind === 'Pi') {
    binderTypes.push({ name: cur.paramName, type: cur.domain });
    curCtx = extendAssum(curCtx, cur.domain, cur.paramName);
    cur = whnfFn(curCtx, cur.codomain);
  }

  const { head, args } = unwindApp(cur);
  if (head.kind !== 'Ind') return null;

  const shiftFromParams = argIndex + binderTypes.length;
  for (const m of members) {
    if (m.headIndName !== head.name) continue;
    if (m.headLevels.length !== head.levels.length) continue;
    if (args.length !== m.headParams.length + m.indices.length) continue;

    let levelsOk = true;
    for (let i = 0; i < head.levels.length; i++) {
      if (!alphaEqual(kType(m.headLevels[i]), kType(head.levels[i]))) {
        levelsOk = false;
        break;
      }
    }
    if (!levelsOk) continue;

    let paramsOk = true;
    for (let i = 0; i < m.headParams.length; i++) {
      const expectedParam = shiftTerm(shiftFromParams, m.headParams[i]);
      if (!alphaEqual(whnfFn(curCtx, args[i]), whnfFn(curCtx, expectedParam))) {
        paramsOk = false;
        break;
      }
    }
    if (!paramsOk) continue;

    return {
      argIndex,
      targetMemberIndex: m.memberIndex,
      binderTypes,
      indexArgs: args.slice(m.headParams.length),
    };
  }

  return null;
}

/**
 * Checks `[KERN-ELIM-002]` / `[TYPE-ELIM-002]` / `[KERN-NEST-005]`:
 * A `Prop` family is a subsingleton iff:
 * - its block is NOT mutual (`families.length === 1`) and has NO nested members (`members.length === 1`), AND
 * - either it has 0 constructors (e.g. `False`), OR it has 1 constructor each of whose non-parameter
 *   arguments either lives in `Prop` or occurs as one of the result indices `\bar t_i`.
 */
function computeIsSubsingletonProp(
  env: KernelEnv,
  decl: KIndBlockDecl,
  members: readonly KClosureMember[],
  hooks: InductiveCheckHooks,
): boolean {
  if (decl.families.length !== 1 || members.length !== 1) return false;
  if (decl.families[0].sort.kind !== 'Prop') return false;
  if (decl.constructors.length === 0) return true;
  if (decl.constructors.length > 1) return false;

  const con = decl.constructors[0];
  let ctx: KCtx = [];
  for (const p of decl.params) {
    ctx = extendAssum(ctx, p.type, p.name);
  }

  const A = con.args.length;
  for (let k = 0; k < A; k++) {
    const arg = con.args[k];
    const s = hooks.inferSort(env, ctx, arg.type);
    if (s.kind !== 'Prop') {
      // Non-Prop argument is allowed ONLY if it occurs as one of the result indices `\bar t_i`.
      const varIdxInResult = A - 1 - k;
      const occursInIndices = con.resultIndices.some((t) => hasFreeVar(t, varIdxInResult));
      if (!occursInIndices) return false;
    }
    ctx = extendAssum(ctx, arg.type, arg.name);
  }
  return true;
}

/**
 * Verifies an entire inductive block declaration and builds its `KCompiledIndBlock`
 * (including `[KERN-IND-001..002]`, `[KERN-POS-001]`, `[KERN-NEST-001..005]`,
 * and `[KERN-ELIM-002]`).
 */
export function compileInductiveBlock(
  env: KernelEnv,
  decl: KIndBlockDecl,
  hooks: InductiveCheckHooks,
): KCompiledIndBlock {
  const span = spanOf(decl.span);

  if (decl.families.length === 0) {
    throw new DeduktDiagnosticError('E6003', span, `inductive block '${decl.name}' must declare at least one family`);
  }
  if (env.inductives.has(decl.name)) {
    throw new DeduktDiagnosticError('E3001', span, `duplicate inductive block '${decl.name}'`);
  }

  // [KERN-IND-002]: All families must be in Prop OR all in Type.
  const firstIsProp = decl.families[0].sort.kind === 'Prop';
  const familyNameSet = new Set<string>();
  const familyIndexMap = new Map<string, number>();

  for (let j = 0; j < decl.families.length; j++) {
    const fam = decl.families[j];
    if (familyNameSet.has(fam.name) || env.familyToBlock.has(fam.name) || env.constants.has(fam.name)) {
      throw new DeduktDiagnosticError('E3001', spanOf(fam.span ?? span), `duplicate family name '${fam.name}'`);
    }
    if ((fam.sort.kind === 'Prop') !== firstIsProp) {
      throw new DeduktDiagnosticError(
        'E6003',
        spanOf(fam.span ?? span),
        `[KERN-IND-002] mutual inductive block '${decl.name}' cannot mix Prop and Type families`,
      );
    }
    if (fam.sort.kind === 'Type') {
      hooks.checkLevelDeclared(fam.sort.level, fam.span ?? span);
    }
    familyNameSet.add(fam.name);
    familyIndexMap.set(fam.name, j);
  }

  // Check parameter telescope Δ_P and index telescopes Δ_j.
  let paramCtx: KCtx = [];
  for (const p of decl.params) {
    hooks.checkNoForbiddenRealOps(env, p.type);
    hooks.inferSort(env, paramCtx, p.type);
    paramCtx = extendAssum(paramCtx, p.type, p.name);
  }

  for (const fam of decl.families) {
    let idxCtx = paramCtx;
    for (const idx of fam.indices) {
      hooks.checkNoForbiddenRealOps(env, idx.type);
      hooks.inferSort(env, idxCtx, idx.type);
      idxCtx = extendAssum(idxCtx, idx.type, idx.name);
    }
  }

  // Build provisional environment containing the block's families so constructor types can reference them.
  const provisionalBlock: KCompiledIndBlock = {
    decl,
    positiveParams: Array.from({ length: decl.params.length }, () => true),
    members: [],
    memberConstructors: [],
    isSubsingletonProp: false,
    hasPropMember: firstIsProp,
  };
  const provInductives = new Map(env.inductives);
  provInductives.set(decl.name, provisionalBlock);
  const provFamToBlock = new Map(env.familyToBlock);
  for (let j = 0; j < decl.families.length; j++) {
    provFamToBlock.set(decl.families[j].name, { blockName: decl.name, familyIndex: j });
  }
  const provEnv: KernelEnv = {
    constants: env.constants,
    inductives: provInductives,
    familyToBlock: provFamToBlock,
    conToBlock: env.conToBlock,
  };

  const whnfInProv = (ctx: KCtx, t: KTerm) => hooks.whnf(provEnv, ctx, t);

  // Check every constructor: [KERN-IND-001], [KERN-IND-002], [KERN-POS-001], and index typing.
  const seenConKeys = new Set<string>();
  for (const con of decl.constructors) {
    const famIdx = familyIndexMap.get(con.familyName);
    if (famIdx === undefined) {
      throw new DeduktDiagnosticError(
        'E6003',
        spanOf(con.span ?? span),
        `constructor '${con.name}' targets unknown family '${con.familyName}' in block '${decl.name}'`,
      );
    }
    const conKey = `${con.familyName}.${con.name}`;
    if (seenConKeys.has(conKey) || env.conToBlock.has(conKey)) {
      throw new DeduktDiagnosticError('E3001', spanOf(con.span ?? span), `duplicate constructor '${conKey}'`);
    }
    seenConKeys.add(conKey);

    const fam = decl.families[famIdx];
    let argCtx = paramCtx;

    for (let k = 0; k < con.args.length; k++) {
      const arg = con.args[k];
      hooks.checkNoForbiddenRealOps(provEnv, arg.type);
      const argSort = hooks.inferSort(provEnv, argCtx, arg.type);

      // [KERN-IND-001]: If s_j = Type_ℓ then Φ ⊨ |s_{ik}| <= ℓ.
      if (fam.sort.kind === 'Type') {
        const argLvl = sortLevel(argSort);
        if (!hooks.entailsLevelLeq(argLvl, fam.sort.level, false, arg.type.span ?? con.span ?? span)) {
          throw new DeduktDiagnosticError(
            'E4070',
            spanOf(arg.type.span ?? con.span ?? span),
            `[KERN-IND-001] constructor '${con.name}' argument #${k} has level ${formatKLevel(argLvl)} exceeding family '${fam.name}' level ${formatKLevel(fam.sort.level)}`,
          );
        }
      }

      // [KERN-POS-001]: Strict positivity of B_k in Ī.
      checkStrictPositivity(
        provEnv,
        whnfInProv,
        argCtx,
        arg.type,
        familyNameSet,
        decl.params.length,
        k,
        arg.type.span ?? con.span ?? span,
      );

      argCtx = extendAssum(argCtx, arg.type, arg.name);
    }

    // Check result indices \bar t_i match Δ_{j_i} and do NOT mention Ī ([KERN-IND-002]).
    if (con.resultIndices.length !== fam.indices.length) {
      throw new DeduktDiagnosticError(
        'E4002',
        spanOf(con.span ?? span),
        `constructor '${con.name}' provides ${con.resultIndices.length} result index(es), expected ${fam.indices.length} for '${fam.name}'`,
      );
    }
    const instIdxTerms: KTerm[] = [];
    for (let idx = 0; idx < fam.indices.length; idx++) {
      const tIdx = con.resultIndices[idx];
      hooks.checkNoForbiddenRealOps(provEnv, tIdx);
      if (intersects(collectIndNames(tIdx), familyNameSet)) {
        throw new DeduktDiagnosticError(
          'E6001',
          spanOf(tIdx.span ?? con.span ?? span),
          `[KERN-IND-002] inductive family cannot occur in constructor '${con.name}' result index '${formatKTerm(tIdx)}'`,
        );
      }
      // Shift fam.indices[idx].type past constructor args, then instantiate prior indices.
      const shiftedIdxTy = shiftTerm(con.args.length, fam.indices[idx].type, idx);
      const expectedIdxTy = instMany(instIdxTerms, shiftedIdxTy);
      hooks.checkType(provEnv, argCtx, tIdx, expectedIdxTy);
      instIdxTerms.push(tIdx);
    }
  }

  // Compute PosParams for future nested inductives referencing this block.
  const positiveParams = computePositiveParams(provEnv, whnfInProv, decl);

  // [KERN-NEST-001]: Build finite nested closure N(Ī).
  const P = decl.params.length;
  const selfLevels = decl.levelParams.map(kLVar);
  const selfParamVars: KTerm[] = [];
  for (let p = 0; p < P; p++) {
    selfParamVars.push(kVar(P - 1 - p));
  }

  const members: KClosureMember[] = decl.families.map((fam, idx) => ({
    memberIndex: idx,
    isNested: false,
    headIndName: fam.name,
    headLevels: selfLevels,
    headParams: selfParamVars,
    indices: fam.indices,
    sort: fam.sort,
  }));

  // Worklist of raw member constructors (collected as N(Ī) expands).
  interface RawMemberCon {
    readonly conName: string;
    readonly sourceIndName: string;
    readonly sourceParamCount: number;
    readonly memberIndex: number;
    readonly args: readonly KParamBinder[];
    readonly resultIndices: readonly KTerm[];
  }
  const rawCons: RawMemberCon[] = [];

  for (let mi = 0; mi < members.length; mi++) {
    const member = members[mi];
    if (!member.isNested) {
      // Direct family constructors
      for (const con of decl.constructors) {
        if (con.familyName !== member.headIndName) continue;
        rawCons.push({
          conName: con.name,
          sourceIndName: con.familyName,
          sourceParamCount: P,
          memberIndex: mi,
          args: con.args,
          resultIndices: con.resultIndices,
        });
        // Scan constructor args for nested instances G \bar C
        let argCtx = paramCtx;
        for (let k = 0; k < con.args.length; k++) {
          const discovered: {
            headIndName: string;
            headLevels: readonly KLevel[];
            headParams: readonly KTerm[];
            span?: SourceSpan;
          }[] = [];
          discoverNestedInstances(provEnv, whnfInProv, argCtx, con.args[k].type, familyNameSet, k, discovered);
          for (const d of discovered) {
            addNestedMemberIfNew(d);
          }
          argCtx = extendAssum(argCtx, con.args[k].type, con.args[k].name);
        }
      }
    } else {
      // Nested member `G \bar C`: instantiate G's constructors with `\bar C` and `headLevels`!
      const gEntry = env.familyToBlock.get(member.headIndName)!;
      const gBlock = env.inductives.get(gEntry.blockName)!;
      const gFam = gBlock.decl.families[gEntry.familyIndex];
      const gP = gBlock.decl.params.length;
      const gLevelMap = new Map<string, KLevel>();
      for (let li = 0; li < gBlock.decl.levelParams.length; li++) {
        gLevelMap.set(gBlock.decl.levelParams[li], member.headLevels[li]);
      }

      for (const gCon of gBlock.decl.constructors) {
        if (gCon.familyName !== gFam.name) continue;
        const instArgs: KParamBinder[] = [];
        let argCtx = paramCtx;

        for (let k = 0; k < gCon.args.length; k++) {
          const lvlSubst = substTermLevels(gCon.args[k].type, gLevelMap);
          const instTy = substEnclosingParams(lvlSubst, gP, member.headParams, k);

          // [KERN-NEST-001]: Re-check [KERN-IND-001] universe admissibility on G \bar C!
          const argSort = hooks.inferSort(provEnv, argCtx, instTy);
          if (member.sort.kind === 'Type') {
            const argLvl = sortLevel(argSort);
            if (!hooks.entailsLevelLeq(argLvl, member.sort.level, false, span)) {
              throw new DeduktDiagnosticError(
                'E4070',
                span,
                `[KERN-NEST-001] nested member '${member.headIndName}' violates [KERN-IND-001] universe admissibility (${formatKLevel(argLvl)} <= ${formatKLevel(member.sort.level)})`,
              );
            }
          }

          // Re-check strict positivity on instantiated argument
          checkStrictPositivity(provEnv, whnfInProv, argCtx, instTy, familyNameSet, P, k, span);

          // Scan for further nested members
          const discovered: {
            headIndName: string;
            headLevels: readonly KLevel[];
            headParams: readonly KTerm[];
            span?: SourceSpan;
          }[] = [];
          discoverNestedInstances(provEnv, whnfInProv, argCtx, instTy, familyNameSet, k, discovered);
          for (const d of discovered) {
            addNestedMemberIfNew(d);
          }

          instArgs.push({ name: gCon.args[k].name, type: instTy });
          argCtx = extendAssum(argCtx, instTy, gCon.args[k].name);
        }

        const instResultIndices = gCon.resultIndices.map((ri) =>
          substEnclosingParams(substTermLevels(ri, gLevelMap), gP, member.headParams, gCon.args.length),
        );

        rawCons.push({
          conName: gCon.name,
          sourceIndName: gCon.familyName,
          sourceParamCount: gP,
          memberIndex: mi,
          args: instArgs,
          resultIndices: instResultIndices,
        });
      }
    }
  }

  function addNestedMemberIfNew(d: {
    headIndName: string;
    headLevels: readonly KLevel[];
    headParams: readonly KTerm[];
    span?: SourceSpan;
  }): void {
    if (members.some((m) => memberMatches(m, d.headIndName, d.headLevels, d.headParams))) {
      return;
    }
    if (members.length >= MAX_NESTED_CLOSURE) {
      throw new DeduktDiagnosticError(
        'E6005',
        spanOf(d.span ?? span),
        `[KERN-NEST-001] infinite nested closure detected for inductive block '${decl.name}' (exceeded ${MAX_NESTED_CLOSURE} members)`,
      );
    }
    const gEntry = env.familyToBlock.get(d.headIndName)!;
    const gBlock = env.inductives.get(gEntry.blockName)!;
    const gFam = gBlock.decl.families[gEntry.familyIndex];
    const gP = gBlock.decl.params.length;
    const gLevelMap = new Map<string, KLevel>();
    for (let li = 0; li < gBlock.decl.levelParams.length; li++) {
      gLevelMap.set(gBlock.decl.levelParams[li], d.headLevels[li]);
    }

    const instIndices: KParamBinder[] = gFam.indices.map((idx, i) => ({
      name: idx.name,
      type: substEnclosingParams(substTermLevels(idx.type, gLevelMap), gP, d.headParams, i),
    }));
    const instSort = substSort(gFam.sort, gLevelMap);

    members.push({
      memberIndex: members.length,
      isNested: true,
      headIndName: d.headIndName,
      headLevels: d.headLevels,
      headParams: d.headParams,
      indices: instIndices,
      sort: instSort,
    });
  }

  // Analyze recursive arguments across all members of N(Ī) ([KERN-NEST-003]).
  const memberConstructors: KCompiledMemberCon[] = rawCons.map((rc) => {
    const recArgs: KRecArgSpec[] = [];
    let argCtx = paramCtx;
    for (let k = 0; k < rc.args.length; k++) {
      const rec = analyzeRecArg(whnfInProv, argCtx, rc.args[k].type, k, members);
      if (rec) recArgs.push(rec);
      argCtx = extendAssum(argCtx, rc.args[k].type, rc.args[k].name);
    }
    return {
      conName: rc.conName,
      sourceIndName: rc.sourceIndName,
      sourceParamCount: rc.sourceParamCount,
      memberIndex: rc.memberIndex,
      args: rc.args,
      resultIndices: rc.resultIndices,
      recArgs,
    };
  });

  const hasPropMember = members.some((m) => m.sort.kind === 'Prop');
  const isSubsingletonProp = computeIsSubsingletonProp(provEnv, decl, members, hooks);

  return {
    decl,
    positiveParams,
    members,
    memberConstructors,
    isSubsingletonProp,
    hasPropMember,
  };
}

// ============================================================================
// [KERN-ELIM-001..002] & [KERN-NEST-002..003]: Generalized Eliminator Typing
// ============================================================================

/**
 * Checks whether eliminating `block` into `motiveSort` is admissible per
 * `[KERN-ELIM-001]`, `[KERN-ELIM-002]`, `[TYPE-ELIM-002]`, `[KERN-NEST-002]`, `[KERN-NEST-005]`.
 */
export function checkEliminationAllowed(
  block: KCompiledIndBlock,
  motiveSort: KSort,
  span?: SourceSpan,
): void {
  if (motiveSort.kind === 'Prop') return; // Eliminating into Prop is always permitted.
  if (!block.hasPropMember) return; // All members live in Type: any motive sort is permitted.
  if (block.isSubsingletonProp) return; // Subsingleton Prop exception ([KERN-ELIM-002], [TYPE-ELIM-002]).

  throw new DeduktDiagnosticError(
    'E6003',
    spanOf(span),
    `[KERN-ELIM-001] large elimination of non-subsingleton Prop inductive block '${block.decl.name}' into ${motiveSort.kind === 'Type' ? `Type<${formatKLevel(motiveSort.level)}>` : 'Prop'} is forbidden`,
  );
}

function liftRecTerm(
  term: KTerm,
  yDepth: number,
  k: number,
  A: number,
  hi: number,
  offsetBefore: number,
): KTerm {
  return renameTerm((n) => {
    if (n < yDepth) return n;
    if (n < yDepth + k) return n + hi + (A - k);
    return n + hi + (A - k) + offsetBefore;
  }, term);
}

/**
 * Builds the full dependent type of `elim_{block, memberIndex, levels, motiveSort}`
 * (Ch. 24.6.2 line 1650 & Ch. 24.6.3 [KERN-NEST-002..003]).
 */
export function buildEliminatorType(
  block: KCompiledIndBlock,
  memberIndex: number,
  levelArgs: readonly KLevel[],
  motiveSort: KSort,
): KTerm {
  const { decl, members, memberConstructors } = block;
  const M = members.length;
  const C = memberConstructors.length;
  const target = members[memberIndex];

  const memberApp = (m: KClosureMember, shiftAboveParams: number, indexTerms: readonly KTerm[]): KTerm =>
    kApps(
      kInd(m.headIndName, m.headLevels),
      ...m.headParams.map((hp) => shiftTerm(shiftAboveParams, hp)),
      ...indexTerms,
    );

  // 1. Target indices & scrutinee -> P_{memberIndex} \bar u z
  const offsetAll = M + C;
  const I_t = target.indices.length;
  const targetIdxBinders: KParamBinder[] = target.indices.map((idx, i) => ({
    name: idx.name,
    type: shiftTerm(offsetAll, idx.type, i),
  }));
  const targetIdxVarsForScrut: KTerm[] = [];
  for (let i = 0; i < I_t; i++) targetIdxVarsForScrut.push(kVar(I_t - 1 - i));
  const scrutTy = memberApp(target, offsetAll + I_t, targetIdxVarsForScrut);

  const targetIdxVarsForRet: KTerm[] = [];
  for (let i = 0; i < I_t; i++) targetIdxVarsForRet.push(kVar(I_t - i));
  const retMotiveVar = kVar(1 + I_t + C + (M - 1 - memberIndex));
  const finalRet = kApps(retMotiveVar, ...targetIdxVarsForRet, kVar(0));

  let body: KTerm = wrapPiTelescope(targetIdxBinders, kPi(scrutTy, finalRet, 'z'));

  // 2. Wrap methods m_{C-1} .. m_0
  for (let c = C - 1; c >= 0; c--) {
    const con = memberConstructors[c];
    const m = members[con.memberIndex];
    const A = con.args.length;
    const H = con.recArgs.length;
    const offsetBefore = M + c;

    // Method argument binders `a_0 .. a_{A-1}`
    const argBinders: KParamBinder[] = con.args.map((a, k) => ({
      name: a.name,
      type: shiftTerm(offsetBefore, a.type, k),
    }));

    // Induction hypothesis binders `h_0 .. h_{H-1}`
    const ihBinders: KParamBinder[] = [];
    for (let hi = 0; hi < H; hi++) {
      const rec = con.recArgs[hi];
      const k = rec.argIndex;
      const Y = rec.binderTypes.length;
      const yBinders: KParamBinder[] = rec.binderTypes.map((yb, yi) => ({
        name: yb.name,
        type: liftRecTerm(yb.type, yi, k, A, hi, offsetBefore),
      }));
      const liftedIdxArgs = rec.indexArgs.map((u) => liftRecTerm(u, Y, k, A, hi, offsetBefore));
      const yVars: KTerm[] = [];
      for (let yi = 0; yi < Y; yi++) yVars.push(kVar(Y - 1 - yi));
      const akApp = kApps(kVar(Y + hi + (A - 1 - k)), ...yVars);
      const motiveVar = kVar(Y + hi + A + c + (M - 1 - rec.targetMemberIndex));
      const ihTy = wrapPiTelescope(yBinders, kApps(motiveVar, ...liftedIdxArgs, akApp));
      ihBinders.push({ name: `ih_${k}`, type: ihTy });
    }

    // Method return type: P_{con.memberIndex} \bar t_c (c \bar p_c \bar a)
    const liftedResultIndices = con.resultIndices.map((t) =>
      renameTerm((n) => (n < A ? n + H : n + H + offsetBefore), t),
    );
    const conParamTerms = m.headParams.map((hp) => shiftTerm(H + A + offsetBefore, hp));
    const aVars: KTerm[] = [];
    for (let k = 0; k < A; k++) aVars.push(kVar(H + (A - 1 - k)));
    const conVal = kApps(
      kCon(con.sourceIndName, con.conName, m.headLevels),
      ...conParamTerms,
      ...aVars,
    );
    const retMotive = kVar(H + A + c + (M - 1 - con.memberIndex));
    const methodRet = kApps(retMotive, ...liftedResultIndices, conVal);

    const methodTy = wrapPiTelescope([...argBinders, ...ihBinders], methodRet);
    body = kPi(methodTy, body, `m_${con.conName}`);
  }

  // 3. Wrap motives P_{M-1} .. P_0
  for (let r = M - 1; r >= 0; r--) {
    const m = members[r];
    const I_r = m.indices.length;
    const mIdxBinders: KParamBinder[] = m.indices.map((idx, i) => ({
      name: idx.name,
      type: shiftTerm(r, idx.type, i),
    }));
    const mIdxVars: KTerm[] = [];
    for (let i = 0; i < I_r; i++) mIdxVars.push(kVar(I_r - 1 - i));
    const mScrutTy = memberApp(m, r + I_r, mIdxVars);
    const motiveTy = wrapPiTelescope(mIdxBinders, kPi(mScrutTy, kSort(motiveSort), 'z'));
    body = kPi(motiveTy, body, `P_${r}`);
  }

  // 4. Wrap shared parameters Δ_P and instantiate block universe levels
  const full = wrapPiTelescope(decl.params, body);
  const levelMap = new Map<string, KLevel>();
  for (let i = 0; i < decl.levelParams.length; i++) {
    levelMap.set(decl.levelParams[i], levelArgs[i]);
  }
  return substTermLevels(full, levelMap);
}

// ============================================================================
// [KERN-ELIM-001] & [KERN-NEST-004]: ι / ι_nest Computation Rule
// ============================================================================

/**
 * Attempts one `ι` or `ι_nest` reduction step on an application spine headed by `KElim`.
 * Returns the reduced term if the scrutinee is a matching constructor application, or `null`.
 */
export function tryReduceIota(
  env: KernelEnv,
  whnfFn: (t: KTerm) => KTerm,
  elimHead: KElim,
  args: readonly KTerm[],
): KTerm | null {
  const block = env.inductives.get(elimHead.blockName);
  if (!block) return null;

  const { decl, members, memberConstructors } = block;
  const target = members[elimHead.memberIndex];
  if (!target) return null;

  const P = decl.params.length;
  const M = members.length;
  const C = memberConstructors.length;
  const I_t = target.indices.length;
  const reqArgs = P + M + C + I_t + 1;

  if (args.length < reqArgs) return null;

  const pArgs = args.slice(0, P);
  const motiveArgs = args.slice(P, P + M);
  const methodArgs = args.slice(P + M, P + M + C);
  const scrutinee = args[P + M + C + I_t];
  const extraArgs = args.slice(reqArgs);

  const scrW = whnfFn(scrutinee);
  const { head: conHead, args: conAllArgs } = unwindApp(scrW);
  if (conHead.kind !== 'Con') return null;

  const methodIdx = memberConstructors.findIndex(
    (mc) =>
      mc.memberIndex === elimHead.memberIndex &&
      mc.sourceIndName === conHead.indName &&
      mc.conName === conHead.conName,
  );
  if (methodIdx === -1) return null;

  const con = memberConstructors[methodIdx];
  if (conAllArgs.length !== con.sourceParamCount + con.args.length) return null;

  const conArgTerms = conAllArgs.slice(con.sourceParamCount);

  const levelMap = new Map<string, KLevel>();
  for (let i = 0; i < decl.levelParams.length; i++) {
    levelMap.set(decl.levelParams[i], elimHead.levels[i]);
  }

  // Build recursive induction hypotheses for each recursive argument `a_k`
  const ihTerms: KTerm[] = [];
  for (const rec of con.recArgs) {
    const k = rec.argIndex;
    const Y = rec.binderTypes.length;
    const envTerms = [...pArgs, ...conArgTerms.slice(0, k)];
    const envLen = envTerms.length;

    const substAtDepth = (t: KTerm, depth: number): KTerm => {
      const lvlSub = substTermLevels(t, levelMap);
      return substTerm((n) => {
        if (n < depth) return kVar(n);
        const offset = n - depth;
        if (offset < envLen) {
          return shiftTerm(depth, envTerms[envLen - 1 - offset]);
        }
        return kVar(n - envLen);
      }, lvlSub);
    };

    const instBinders: KParamBinder[] = rec.binderTypes.map((yb, yi) => ({
      name: yb.name,
      type: substAtDepth(yb.type, yi),
    }));
    const instIdxArgs = rec.indexArgs.map((u) => substAtDepth(u, Y));
    const yVars: KTerm[] = [];
    for (let yi = 0; yi < Y; yi++) yVars.push(kVar(Y - 1 - yi));

    const recCall = kApps(
      kElim(elimHead.blockName, elimHead.motiveSort, elimHead.levels, rec.targetMemberIndex),
      ...pArgs.map((x) => shiftTerm(Y, x)),
      ...motiveArgs.map((x) => shiftTerm(Y, x)),
      ...methodArgs.map((x) => shiftTerm(Y, x)),
      ...instIdxArgs,
      kApps(shiftTerm(Y, conArgTerms[k]), ...yVars),
    );
    ihTerms.push(wrapLamTelescope(instBinders, recCall));
  }

  return kApps(methodArgs[methodIdx], ...conArgTerms, ...ihTerms, ...extraArgs);
}

// ============================================================================
// Standard Kernel Connectives & Inductives (Ch. 24.6.4 & Ch. 24.10)
// ============================================================================

export function makeTrueBlock(): KIndBlockDecl {
  return {
    name: 'True',
    levelParams: [],
    constraints: [],
    params: [],
    families: [{ name: 'True', indices: [], sort: K_PROP }],
    constructors: [{ name: 'trivial', familyName: 'True', args: [], resultIndices: [] }],
  };
}

export function makeFalseBlock(): KIndBlockDecl {
  return {
    name: 'False',
    levelParams: [],
    constraints: [],
    params: [],
    families: [{ name: 'False', indices: [], sort: K_PROP }],
    constructors: [],
  };
}

export function makeAndBlock(): KIndBlockDecl {
  return {
    name: 'And',
    levelParams: [],
    constraints: [],
    params: [
      { name: 'P', type: kProp() },
      { name: 'Q', type: kProp() },
    ],
    families: [{ name: 'And', indices: [], sort: K_PROP }],
    constructors: [
      {
        name: 'intro',
        familyName: 'And',
        // Under Δ_P = [P, Q]: P is #1, Q is #0; after a0:P, Q is #1.
        args: [
          { name: 'left', type: kVar(1) },
          { name: 'right', type: kVar(1) },
        ],
        resultIndices: [],
      },
    ],
  };
}

export function makeOrBlock(): KIndBlockDecl {
  return {
    name: 'Or',
    levelParams: [],
    constraints: [],
    params: [
      { name: 'P', type: kProp() },
      { name: 'Q', type: kProp() },
    ],
    families: [{ name: 'Or', indices: [], sort: K_PROP }],
    constructors: [
      { name: 'inl', familyName: 'Or', args: [{ name: 'h', type: kVar(1) }], resultIndices: [] },
      { name: 'inr', familyName: 'Or', args: [{ name: 'h', type: kVar(0) }], resultIndices: [] },
    ],
  };
}

export function makeExistsBlock(): KIndBlockDecl {
  return {
    name: 'Exists',
    levelParams: ['u'],
    constraints: [],
    params: [
      { name: 'A', type: kType(kLVar('u')) },
      { name: 'P', type: kArrow(kVar(0), kProp()) },
    ],
    families: [{ name: 'Exists', indices: [], sort: K_PROP }],
    constructors: [
      {
        name: 'ex',
        familyName: 'Exists',
        // Under Δ_P = [A, P]: A is #1, P is #0; after x:A, P is #1 and x is #0.
        args: [
          { name: 'x', type: kVar(1) },
          { name: 'h', type: kApp(kVar(1), kVar(0)) },
        ],
        resultIndices: [],
      },
    ],
  };
}

export function makeEqBlock(): KIndBlockDecl {
  return {
    name: 'Eq',
    levelParams: ['u'],
    constraints: [],
    params: [
      { name: 'A', type: kType(kLVar('u')) },
      { name: 'a', type: kVar(0) },
    ],
    families: [
      {
        name: 'Eq',
        // Under Δ_P = [A, a]: A is #1.
        indices: [{ name: 'b', type: kVar(1) }],
        sort: K_PROP,
      },
    ],
    constructors: [
      {
        name: 'refl',
        familyName: 'Eq',
        args: [],
        // Under Δ_P = [A, a]: a is #0.
        resultIndices: [kVar(0)],
      },
    ],
  };
}

export function makeDecidableBlock(): KIndBlockDecl {
  return {
    name: 'Decidable',
    levelParams: [],
    constraints: [],
    params: [{ name: 'P', type: kProp() }],
    families: [{ name: 'Decidable', indices: [], sort: kTypeSort(K_LZERO) }],
    constructors: [
      { name: 'isTrue', familyName: 'Decidable', args: [{ name: 'h', type: kVar(0) }], resultIndices: [] },
      {
        name: 'isFalse',
        familyName: 'Decidable',
        args: [{ name: 'h', type: kArrow(kVar(0), kInd('False')) }],
        resultIndices: [],
      },
    ],
  };
}

export function makeAccBlock(): KIndBlockDecl {
  const u = kLVar('u');
  return {
    name: 'Acc',
    levelParams: ['u'],
    constraints: [],
    params: [
      { name: 'A', type: kType(u) },
      { name: 'R', type: kArrow(kVar(0), kArrow(kVar(0), kProp())) },
    ],
    families: [
      {
        name: 'Acc',
        indices: [{ name: 'x', type: kVar(1) }],
        sort: K_PROP,
      },
    ],
    constructors: [
      {
        name: 'intro',
        familyName: 'Acc',
        // Under Δ_P = [A (#1), R (#0)]:
        // a_0 = x : A (#1)
        // a_1 = h : Π (y : A [#2]). R [#2] y [#0] x [#1] -> Acc<u> A [#4] R [#3] y [#1]
        args: [
          { name: 'x', type: kVar(1) },
          {
            name: 'h',
            type: kPi(
              kVar(2),
              kArrow(
                kApps(kVar(2), kVar(0), kVar(1)),
                kApps(kInd('Acc', [u]), kVar(3), kVar(2), kVar(0)),
              ),
              'y',
            ),
          },
        ],
        // Result index: x (#1 under [x, h])
        resultIndices: [kVar(1)],
      },
    ],
  };
}

export function makeBoolBlock(): KIndBlockDecl {
  return {
    name: 'Bool',
    levelParams: [],
    constraints: [],
    params: [],
    families: [{ name: 'Bool', indices: [], sort: kTypeSort(K_LZERO) }],
    constructors: [
      { name: 'true', familyName: 'Bool', args: [], resultIndices: [] },
      { name: 'false', familyName: 'Bool', args: [], resultIndices: [] },
    ],
  };
}

export function makeNatBlock(): KIndBlockDecl {
  return {
    name: 'Nat',
    levelParams: [],
    constraints: [],
    params: [],
    families: [{ name: 'Nat', indices: [], sort: kTypeSort(K_LZERO) }],
    constructors: [
      { name: 'zero', familyName: 'Nat', args: [], resultIndices: [] },
      { name: 'succ', familyName: 'Nat', args: [{ name: 'n', type: kInd('Nat') }], resultIndices: [] },
    ],
  };
}

export function makeListBlock(): KIndBlockDecl {
  const u = kLVar('u');
  return {
    name: 'List',
    levelParams: ['u'],
    constraints: [],
    params: [{ name: 'A', type: kType(u) }],
    families: [{ name: 'List', indices: [], sort: kTypeSort(u) }],
    constructors: [
      { name: 'nil', familyName: 'List', args: [], resultIndices: [] },
      {
        name: 'cons',
        familyName: 'List',
        args: [
          { name: 'head', type: kVar(0) },
          { name: 'tail', type: kApp(kInd('List', [u]), kVar(1)) },
        ],
        resultIndices: [],
      },
    ],
  };
}

export function makeRoseBlock(): KIndBlockDecl {
  return {
    name: 'Rose',
    levelParams: [],
    constraints: [],
    params: [],
    families: [{ name: 'Rose', indices: [], sort: kTypeSort(K_LZERO) }],
    constructors: [
      {
        name: 'node',
        familyName: 'Rose',
        args: [
          { name: 'label', type: kInd('Nat') },
          { name: 'kids', type: kApp(kInd('List', [K_LZERO]), kInd('Rose')) },
        ],
        resultIndices: [],
      },
    ],
  };
}
