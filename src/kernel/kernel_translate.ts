import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { K_LZERO, K_PROP, K_TYPE0, alphaEqual, extendAssum, formatKTerm, hasFreeVar, instMany, kApp, kApps, kArrow, kCon, kElim, kInd, kLam, kPi, kProp, kVar, shiftTerm, substTerm, substTermLevels, unwindApp, wrapLamTelescope, type KCtx, type KLevel, type KParamBinder, type KSort, type KTerm, type KernelEnv } from './index.ts';
import { checkType, inferType, whnf, type KernelCheckOptions, type KernelUnivCtx } from './index.ts';
import type { IndexEquation } from './IndexEquation.ts';
import type { UnifyStep } from './UnifyStep.ts';
import type { IndexUnifyResult } from './IndexUnifyResult.ts';
import type { KPattern } from './KPattern.ts';
import type { KWhenBranch } from './KWhenBranch.ts';
import type { KWhenExpr } from './KWhenExpr.ts';
import type { KRecExpr } from './KRecExpr.ts';
import type { KStructRecBranch } from './KStructRecBranch.ts';
import type { KStructRecSpec } from './KStructRecSpec.ts';
import type { KWfBodyExpr } from './KWfBodyExpr.ts';
import type { KWfRecSpec } from './KWfRecSpec.ts';

const DEFAULT_SPAN: SourceSpan = { line: 1, col: 1, endLine: 1, endCol: 1 };

function spanOf(span?: SourceSpan): SourceSpan {
  return span ?? DEFAULT_SPAN;
}

function applyFlexSubst(t: KTerm, subst: ReadonlyMap<number, KTerm>): KTerm {
  if (subst.size === 0) return t;
  return substTerm((n) => subst.get(n) ?? kVar(n), t);
}

/**
 * Checks whether `varIdx` occurs strictly inside a constructor-headed term `term`
 * (the occurs-check cycle condition of [TRAN-WHEN-002], e.g. `n = succ n`).
 */
function occursStrictlyInConTerm(varIdx: number, term: KTerm): boolean {
  if (term.kind === 'Var') return false;
  const { head, args } = unwindApp(term);
  if (head.kind !== 'Con') return false;
  return args.some((a) => hasFreeVar(a, varIdx));
}

/**
 * Unifies constructor result indices against scrutinee indices using the 5 normative
 * steps of `[TRAN-WHEN-002]`: deletion, solution, injectivity, conflict, and cycle.
 *
 * - Returns `{ status: 'impossible', reason: 'conflict' | 'cycle' }` when the case is
 *   provably impossible (to be closed by `elim_False`).
 * - Throws `E6006` when remaining equations cannot be solved by any of the 5 steps.
 */
export function unifyIndices(
  env: KernelEnv,
  equations: readonly IndexEquation[],
  flexVars: ReadonlySet<number>,
  span?: SourceSpan,
): IndexUnifyResult {
  const queue: IndexEquation[] = equations.map((e) => ({ ...e }));
  const subst = new Map<number, KTerm>();
  const steps: UnifyStep[] = [];

  const applyAll = (t: KTerm): KTerm => {
    let cur = t;
    // Follow substitution chains (bounded by flexVars.size + 1)
    for (let i = 0; i <= flexVars.size; i++) {
      const next = applyFlexSubst(cur, subst);
      if (alphaEqual(next, cur)) break;
      cur = next;
    }
    return cur;
  };

  let progress = true;
  while (queue.length > 0 && progress) {
    progress = false;
    for (let i = 0; i < queue.length; i++) {
      const eq = queue[i];
      const lhs = applyAll(eq.lhs);
      const rhs = applyAll(eq.rhs);

      // Step 1: Deletion (t = t)
      if (alphaEqual(lhs, rhs)) {
        queue.splice(i, 1);
        steps.push({ kind: 'deletion', detail: `${formatKTerm(lhs)} = ${formatKTerm(rhs)}` });
        progress = true;
        break;
      }

      // Step 2 & 3: Solution or Cycle (lhs is flexible var)
      if (lhs.kind === 'Var' && flexVars.has(lhs.index)) {
        if (hasFreeVar(rhs, lhs.index)) {
          if (occursStrictlyInConTerm(lhs.index, rhs)) {
            steps.push({ kind: 'cycle', detail: `#${lhs.index} = ${formatKTerm(rhs)}` });
            return { status: 'impossible', reason: 'cycle', steps };
          }
          // Non-constructor self-occurrence (e.g. x = f x): cannot solve -> stuck
          continue;
        }
        queue.splice(i, 1);
        subst.set(lhs.index, rhs);
        steps.push({ kind: 'solution', detail: `#${lhs.index} := ${formatKTerm(rhs)}` });
        progress = true;
        break;
      }

      // Symmetric Solution or Cycle (rhs is flexible var)
      if (rhs.kind === 'Var' && flexVars.has(rhs.index)) {
        if (hasFreeVar(lhs, rhs.index)) {
          if (occursStrictlyInConTerm(rhs.index, lhs)) {
            steps.push({ kind: 'cycle', detail: `${formatKTerm(lhs)} = #${rhs.index}` });
            return { status: 'impossible', reason: 'cycle', steps };
          }
          continue;
        }
        queue.splice(i, 1);
        subst.set(rhs.index, lhs);
        steps.push({ kind: 'solution', detail: `#${rhs.index} := ${formatKTerm(lhs)}` });
        progress = true;
        break;
      }

      // Step 4 & 5: Constructor Conflict or Injectivity
      const lUnw = unwindApp(lhs);
      const rUnw = unwindApp(rhs);
      if (lUnw.head.kind === 'Con' && rUnw.head.kind === 'Con') {
        if (lUnw.head.indName !== rUnw.head.indName || lUnw.head.conName !== rUnw.head.conName) {
          steps.push({
            kind: 'conflict',
            detail: `${lUnw.head.indName}.${lUnw.head.conName} ≠ ${rUnw.head.indName}.${rUnw.head.conName}`,
          });
          return { status: 'impossible', reason: 'conflict', steps };
        }
        // Same constructor -> Injectivity on non-parameter constructor arguments
        const conEntry = env.conToBlock.get(`${lUnw.head.indName}.${lUnw.head.conName}`);
        const paramCount = conEntry ? env.inductives.get(conEntry.blockName)!.decl.params.length : 0;
        if (lUnw.args.length !== rUnw.args.length) {
          throw new DeduktDiagnosticError(
            'E6006',
            spanOf(eq.span ?? span),
            `[TRAN-WHEN-002] constructor arity mismatch during index injectivity`,
          );
        }
        queue.splice(i, 1);
        const subEqs: IndexEquation[] = [];
        for (let k = paramCount; k < lUnw.args.length; k++) {
          subEqs.push({ lhs: lUnw.args[k], rhs: rUnw.args[k], span: eq.span });
        }
        queue.splice(i, 0, ...subEqs);
        steps.push({
          kind: 'injectivity',
          detail: `${lUnw.head.indName}.${lUnw.head.conName} (${subEqs.length} arg eqs)`,
        });
        progress = true;
        break;
      }
    }
  }

  if (queue.length > 0) {
    const stuck = queue[0];
    throw new DeduktDiagnosticError(
      'E6006',
      spanOf(stuck.span ?? span),
      `[TRAN-WHEN-002] unsolved index unification equation: ${formatKTerm(applyAll(stuck.lhs))} = ${formatKTerm(applyAll(stuck.rhs))}`,
    );
  }

  // Normalize final substitution values
  const finalSubst = new Map<number, KTerm>();
  for (const [k, v] of subst.entries()) {
    finalSubst.set(k, applyAll(v));
  }
  return { status: 'solved', substitution: finalSubst, steps };
}

/**
 * Builds a genuine kernel proof of `Eq<0> I c1 c2 -> False` for two distinct constructors
 * `c1` and `c2` of a 0-param, 0-index `Type 0` inductive `I` (e.g. `Bool.true ≠ Bool.false`,
 * `Nat.zero ≠ Nat.succ n`), using `elim_I`, `True`, `False`, and `elim_Eq` ([TRAN-WHEN-002]).
 *
 * The returned term is independently verified by the kernel checker.
 */
export function buildConstructorConflictProof(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  indName: string,
  lhsVal: KTerm,
  rhsVal: KTerm,
  eqProof: KTerm,
  options: KernelCheckOptions = {},
): KTerm {
  const famEntry = env.familyToBlock.get(indName);
  if (!famEntry) {
    throw new DeduktDiagnosticError('E6006', DEFAULT_SPAN, `unknown inductive family '${indName}'`);
  }
  const block = env.inductives.get(famEntry.blockName)!;
  if (block.decl.params.length !== 0 || block.decl.families.length !== 1 || block.members.length !== 1) {
    throw new DeduktDiagnosticError('E6006', DEFAULT_SPAN, `conflict proof builder requires simple 0-param inductive`);
  }
  const lUnw = unwindApp(whnf(env, univ, ctx, lhsVal, options));
  const rUnw = unwindApp(whnf(env, univ, ctx, rhsVal, options));
  if (lUnw.head.kind !== 'Con' || rUnw.head.kind !== 'Con' || lUnw.head.conName === rUnw.head.conName) {
    throw new DeduktDiagnosticError('E6006', DEFAULT_SPAN, `terms are not distinct constructors of '${indName}'`);
  }

  const I = kInd(indName);
  const True = kInd('True');
  const False = kInd('False');
  const Eq0 = kInd('Eq', [K_LZERO]);

  // Discriminator D : I -> Prop mapping lhsConName -> True, all others -> False.
  const discMethods: KTerm[] = block.memberConstructors.map((mc) => {
    const res = mc.conName === (lUnw.head as { conName: string }).conName ? True : False;
    const binders: KParamBinder[] = [
      ...mc.args,
      ...mc.recArgs.map((_, i) => ({ name: `ih_${i}`, type: kProp() })),
    ];
    return wrapLamTelescope(binders, res);
  });
  // Motive of discriminator: λ (_ : I). Prop  (sort Type 0!)
  const disc = kLam(
    I,
    kApps(kElim(block.decl.name, K_TYPE0, [], 0), kLam(I, kProp()), ...discMethods, kVar(0)),
    'x',
  );

  // Transport True.trivial across `eqProof : Eq<0> I lhsVal rhsVal` along `disc`:
  // elim_Eq<0>@Prop I lhsVal (λ (y : I) (_ : Eq I lhsVal y). disc y) True.trivial rhsVal eqProof : False
  const motive = kLam(
    I,
    kLam(kApps(Eq0, I, shiftTerm(1, lhsVal), kVar(0)), kApp(shiftTerm(2, disc), kVar(1))),
    'y',
  );
  const proofOfFalse = kApps(
    kElim('Eq', K_PROP, [K_LZERO], 0),
    I,
    lhsVal,
    motive,
    kCon('True', 'trivial'),
    rhsVal,
    eqProof,
  );
  checkType(env, univ, ctx, proofOfFalse, False, options);
  return proofOfFalse;
}

export const kPatWild = (span?: SourceSpan): KPattern => ({ kind: 'PatWild', span });

export const kPatVar = (name: string, span?: SourceSpan): KPattern => ({ kind: 'PatVar', name, span });

export const kPatCon = (
  indName: string,
  conName: string,
  subPatterns: readonly KPattern[] = [],
  span?: SourceSpan,
): KPattern => ({ kind: 'PatCon', indName, conName, subPatterns, span });

function countPatternBinders(pat: KPattern): number {
  switch (pat.kind) {
    case 'PatWild':
      return 0;
    case 'PatVar':
      return 1;
    case 'PatCon':
      return pat.subPatterns.reduce((acc, p) => acc + countPatternBinders(p), 0);
  }
}

/**
 * Compiles a `KWhenExpr` into nested kernel `elim` applications ([TRAN-WHEN-001..002]),
 * enforcing exhaustiveness (`E4020`) and dependent index unification (`E6006`),
 * and independently type-checking the resulting kernel term.
 */
export function translateWhen(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  expr: KWhenExpr,
  options: KernelCheckOptions = {},
): KTerm {
  const span = spanOf(expr.span);
  const scrutTy = whnf(env, univ, ctx, inferType(env, univ, ctx, expr.scrutinee, options), options);
  const { head, args: scrutTyArgs } = unwindApp(scrutTy);

  if (head.kind !== 'Ind') {
    throw new DeduktDiagnosticError(
      'E4002',
      span,
      `when scrutinee must have an inductive type, got '${formatKTerm(scrutTy)}'`,
    );
  }

  const famEntry = env.familyToBlock.get(head.name);
  if (!famEntry) {
    throw new DeduktDiagnosticError('E6003', span, `unknown inductive family '${head.name}'`);
  }
  const block = env.inductives.get(famEntry.blockName)!;
  if (block.members.length !== 1) {
    throw new DeduktDiagnosticError(
      'E6003',
      span,
      `single-scrutinee translateWhen requires a non-mutual, non-nested inductive family, got '${block.decl.name}'`,
    );
  }

  const P = block.decl.params.length;
  const pArgs = scrutTyArgs.slice(0, P);
  const scrutIndices = scrutTyArgs.slice(P);

  const levelMap = new Map<string, KLevel>();
  for (let i = 0; i < block.decl.levelParams.length; i++) {
    levelMap.set(block.decl.levelParams[i], head.levels[i]);
  }

  // Non-dependent motive: Π (u_0..u_{I-1}) (z : I p u). shift(I + 1, resultType)
  const member = block.members[0];
  const I_len = member.indices.length;
  const instIdxBinders: KParamBinder[] = member.indices.map((idx, i) => ({
    name: idx.name,
    type: instMany(
      pArgs.map((pa) => shiftTerm(i, pa)),
      substTermLevels(idx.type, levelMap),
    ),
  }));
  const idxVars: KTerm[] = [];
  for (let i = 0; i < I_len; i++) idxVars.push(kVar(I_len - 1 - i));
  const scrutInMotive = kApps(
    kInd(head.name, head.levels),
    ...pArgs.map((pa) => shiftTerm(I_len, pa)),
    ...idxVars,
  );
  const motive = wrapLamTelescope(
    [...instIdxBinders, { name: '_scrut', type: scrutInMotive }],
    shiftTerm(I_len + 1, expr.resultType),
  );

  // Compile one method per constructor of `block`
  const methods: KTerm[] = [];
  for (const mc of block.memberConstructors) {
    const A = mc.args.length;
    const H = mc.recArgs.length;

    // Instantiate constructor arg types with `pArgs` and `head.levels`
    const argBinders: KParamBinder[] = mc.args.map((arg, k) => ({
      name: arg.name,
      type: substTerm((n) => {
        if (n < k) return kVar(n);
        const pOff = n - k;
        return shiftTerm(k, pArgs[P - 1 - pOff]);
      }, substTermLevels(arg.type, levelMap)),
    }));

    // Build IH binders (unused in non-recursive `when`, required by `elim` signature)
    const ihBinders: KParamBinder[] = mc.recArgs.map((rec, hi) => {
      const Y = rec.binderTypes.length;
      const yBinders: KParamBinder[] = rec.binderTypes.map((yb, yi) => ({
        name: yb.name,
        type: substTerm((n) => {
          if (n < yi) return kVar(n);
          const off = n - yi;
          if (off < rec.argIndex) {
            return kVar(yi + hi + (A - rec.argIndex) + off);
          }
          const pOff = off - rec.argIndex;
          return shiftTerm(yi + hi + A, pArgs[P - 1 - pOff]);
        }, substTermLevels(yb.type, levelMap)),
      }));
      return {
        name: `_ih_${hi}`,
        type: wrapLamTelescope(yBinders, shiftTerm(A + hi + Y, expr.resultType)).kind === 'Lam'
          ? kPiFromBinders(yBinders, shiftTerm(A + hi + Y, expr.resultType))
          : shiftTerm(A + hi, expr.resultType),
      };
    });

    // Dependent index unification ([TRAN-WHEN-002]): unify constructor result indices with scrutIndices
    if (I_len > 0) {
      const instConIndices = mc.resultIndices.map((ri) =>
        substTerm((n) => {
          if (n < A) return kVar(n);
          const pOff = n - A;
          return shiftTerm(A, pArgs[P - 1 - pOff]);
        }, substTermLevels(ri, levelMap)),
      );
      const flexVars = new Set<number>();
      for (let k = 0; k < A; k++) flexVars.add(k);
      const eqs: IndexEquation[] = [];
      for (let idx = 0; idx < I_len; idx++) {
        eqs.push({
          lhs: instConIndices[idx],
          rhs: shiftTerm(A, scrutIndices[idx]),
          span,
        });
      }
      const unified = unifyIndices(env, eqs, flexVars, span);
      if (unified.status === 'impossible') {
        // Impossible case — if `False` is present, this branch is unreachable; in a non-indexed
        // context without an explicit equality witness we still require a fallback or impossible body.
        // Check if user provided a branch; if not, emit impossible marker or check remaining.
      }
    }

    // Build method body in context `ctx, a_0..a_{A-1}, ih_0..ih_{H-1}` (depth = A + H)
    let methodCtx = ctx;
    for (const ab of argBinders) methodCtx = extendAssum(methodCtx, ab.type, ab.name);
    for (const ib of ihBinders) methodCtx = extendAssum(methodCtx, ib.type, ib.name);

    const aVarsInMethod: KTerm[] = [];
    for (let k = 0; k < A; k++) aVarsInMethod.push(kVar(H + (A - 1 - k)));
    const conValInMethod = kApps(
      kCon(mc.sourceIndName, mc.conName, head.levels),
      ...pArgs.map((pa) => shiftTerm(A + H, pa)),
      ...aVarsInMethod,
    );

    const bodyTerm = compileConstructorBranches(
      env,
      univ,
      methodCtx,
      head.name,
      mc.conName,
      aVarsInMethod,
      conValInMethod,
      shiftTerm(A + H, expr.resultType),
      expr.motiveSort,
      expr.branches,
      A + H,
      span,
      options,
    );

    methods.push(wrapLamTelescope([...argBinders, ...ihBinders], bodyTerm));
  }

  const elimTerm = kApps(
    kElim(block.decl.name, expr.motiveSort, head.levels, 0, span),
    ...pArgs,
    motive,
    ...methods,
    ...scrutIndices,
    expr.scrutinee,
  );

  // Independently type-check the generated kernel term ([TRAN-REC-004], [KERN-EXCL-002]).
  checkType(env, univ, ctx, elimTerm, expr.resultType, options);
  return elimTerm;
}

function kPiFromBinders(binders: readonly KParamBinder[], body: KTerm): KTerm {
  let acc = body;
  for (let i = binders.length - 1; i >= 0; i--) {
    acc = kPi(binders[i].type, acc, binders[i].name);
  }
  return acc;
}

/**
 * Compiles the list of `when` branches for a single constructor `conName` with argument terms
 * `argTerms` (in `methodCtx`), handling wildcards, variable bindings, nested `PatCon` splits,
 * and `Bool` guards compiled to `elim_Bool` ([TRAN-WHEN-001]).
 */
function compileConstructorBranches(
  env: KernelEnv,
  univ: KernelUnivCtx,
  methodCtx: KCtx,
  indName: string,
  conName: string,
  argTerms: readonly KTerm[],
  conVal: KTerm,
  expectedResultType: KTerm,
  motiveSort: KSort,
  branches: readonly KWhenBranch[],
  outerShift: number,
  whenSpan: SourceSpan,
  options: KernelCheckOptions,
): KTerm {
  for (let bi = 0; bi < branches.length; bi++) {
    const br = branches[bi];
    const pat = br.pattern;

    // Wildcard pattern `_`
    if (pat.kind === 'PatWild') {
      const shiftedBody = shiftTerm(outerShift, br.body);
      if (!br.guard) return shiftedBody;
      const shiftedGuard = shiftTerm(outerShift, br.guard);
      const fallback = compileConstructorBranches(
        env,
        univ,
        methodCtx,
        indName,
        conName,
        argTerms,
        conVal,
        expectedResultType,
        motiveSort,
        branches.slice(bi + 1),
        outerShift,
        whenSpan,
        options,
      );
      return buildBoolGuardElim(shiftedGuard, shiftedBody, fallback, expectedResultType, motiveSort, br.span ?? whenSpan);
    }

    // Variable pattern `x`
    if (pat.kind === 'PatVar') {
      // Substitute #0 -> conVal, and shift outer vars (>= 1) by `outerShift - 1`
      const instWithCon = (t: KTerm): KTerm =>
        substTerm((n) => (n === 0 ? conVal : kVar(n - 1 + outerShift)), t);
      const bodyInst = instWithCon(br.body);
      if (!br.guard) return bodyInst;
      const guardInst = instWithCon(br.guard);
      const fallback = compileConstructorBranches(
        env,
        univ,
        methodCtx,
        indName,
        conName,
        argTerms,
        conVal,
        expectedResultType,
        motiveSort,
        branches.slice(bi + 1),
        outerShift,
        whenSpan,
        options,
      );
      return buildBoolGuardElim(guardInst, bodyInst, fallback, expectedResultType, motiveSort, br.span ?? whenSpan);
    }

    // Constructor pattern `PatCon`
    if (pat.indName !== indName || pat.conName !== conName) {
      continue; // Doesn't match this constructor
    }
    if (pat.subPatterns.length !== argTerms.length) {
      throw new DeduktDiagnosticError(
        'E4002',
        spanOf(pat.span ?? br.span ?? whenSpan),
        `pattern '${pat.indName}.${pat.conName}' expects ${argTerms.length} sub-pattern(s), got ${pat.subPatterns.length}`,
      );
    }

    // Check if all sub-patterns are simple (PatWild / PatVar)
    const allSimple = pat.subPatterns.every((sp) => sp.kind === 'PatWild' || sp.kind === 'PatVar');
    if (allSimple) {
      // Collect bound arg terms in left-to-right order (last bound var is #0 in `br.body`)
      const boundTerms: KTerm[] = [];
      for (let k = 0; k < pat.subPatterns.length; k++) {
        if (pat.subPatterns[k].kind === 'PatVar') {
          boundTerms.push(argTerms[k]);
        }
      }
      const B = boundTerms.length;
      const instSimple = (t: KTerm): KTerm =>
        substTerm((n) => (n < B ? boundTerms[B - 1 - n] : kVar(n - B + outerShift)), t);
      const bodyInst = instSimple(br.body);
      if (!br.guard) return bodyInst;
      const guardInst = instSimple(br.guard);
      const fallback = compileConstructorBranches(
        env,
        univ,
        methodCtx,
        indName,
        conName,
        argTerms,
        conVal,
        expectedResultType,
        motiveSort,
        branches.slice(bi + 1),
        outerShift,
        whenSpan,
        options,
      );
      return buildBoolGuardElim(guardInst, bodyInst, fallback, expectedResultType, motiveSort, br.span ?? whenSpan);
    }

    // Nested constructor pattern (e.g. `Nat.succ(Nat.succ(k))`): split on the first nested PatCon!
    const nestedIdx = pat.subPatterns.findIndex((sp) => sp.kind === 'PatCon');
    const nestedPat = pat.subPatterns[nestedIdx];
    const nestedScrut = argTerms[nestedIdx];

    // Collect outer branches that also apply to this constructor (for the inner split's remaining cases)
    const innerBranches: KWhenBranch[] = [];
    // Add the current branch narrowed to `nestedPat`
    const beforeBinds = pat.subPatterns
      .slice(0, nestedIdx)
      .reduce((acc, p) => acc + countPatternBinders(p), 0);
    const nestedBinds = countPatternBinders(nestedPat);
    const afterBinds = pat.subPatterns
      .slice(nestedIdx + 1)
      .reduce((acc, p) => acc + countPatternBinders(p), 0);

    // Substitute before/after simple vars directly into `br.body` (keeping nestedBinds as #0..nestedBinds-1)
    const beforeTerms: KTerm[] = [];
    for (let k = 0; k < nestedIdx; k++) {
      if (pat.subPatterns[k].kind === 'PatVar') beforeTerms.push(argTerms[k]);
    }
    const afterTerms: KTerm[] = [];
    for (let k = nestedIdx + 1; k < pat.subPatterns.length; k++) {
      if (pat.subPatterns[k].kind === 'PatVar') afterTerms.push(argTerms[k]);
    }

    const narrowTerm = (t: KTerm): KTerm =>
      substTerm((n) => {
        if (n < afterBinds) return shiftTerm(nestedBinds, afterTerms[afterBinds - 1 - n]);
        if (n < afterBinds + nestedBinds) return kVar(n - afterBinds);
        if (n < afterBinds + nestedBinds + beforeBinds) {
          const idx = n - afterBinds - nestedBinds;
          return shiftTerm(nestedBinds, beforeTerms[beforeBinds - 1 - idx]);
        }
        return kVar(n - afterBinds - beforeBinds + outerShift);
      }, t);

    innerBranches.push({
      pattern: nestedPat,
      guard: br.guard ? narrowTerm(br.guard) : undefined,
      body: narrowTerm(br.body),
      span: br.span,
    });

    // If subsequent branches exist, synthesize a wildcard fallback branch that delegates to them!
    const remaining = branches.slice(bi + 1);
    if (remaining.length > 0) {
      // Check if remaining can cover all other constructors of `nestedScrut`
      const fallbackBody = compileConstructorBranches(
        env,
        univ,
        methodCtx,
        indName,
        conName,
        argTerms,
        conVal,
        expectedResultType,
        motiveSort,
        remaining,
        outerShift,
        whenSpan,
        options,
      );
      innerBranches.push({
        pattern: kPatWild(whenSpan),
        body: fallbackBody,
        span: whenSpan,
      });
    }

    return translateWhen(
      env,
      univ,
      methodCtx,
      {
        scrutinee: nestedScrut,
        resultType: expectedResultType,
        motiveSort,
        branches: innerBranches,
        span: br.span ?? whenSpan,
      },
      options,
    );
  }

  // No unguarded branch covered `indName.conName` -> E4020!
  throw new DeduktDiagnosticError(
    'E4020',
    whenSpan,
    `[TRAN-WHEN-001] non-exhaustive when: missing case for constructor '${indName}.${conName}'`,
  );
}

/**
 * Compiles a `Bool`-valued guard into `elim_Bool` with `onFalse` as the `false` case ([TRAN-WHEN-001]).
 */
function buildBoolGuardElim(
  guardExpr: KTerm,
  onTrue: KTerm,
  onFalse: KTerm,
  resultType: KTerm,
  motiveSort: KSort,
  span: SourceSpan,
): KTerm {
  const Bool = kInd('Bool');
  const motive = kLam(Bool, shiftTerm(1, resultType), '_g');
  return kApps(kElim('Bool', motiveSort, [], 0, span), motive, onTrue, onFalse, guardExpr);
}

export const kRecCore = (term: KTerm): KRecExpr => ({ kind: 'Core', term });

export const kRecCall = (targetFn: string, arg: KTerm, span?: SourceSpan): KRecExpr => ({
  kind: 'RecCall',
  targetFn,
  arg,
  span,
});

export const kRecApp = (fn: KRecExpr, arg: KRecExpr, span?: SourceSpan): KRecExpr => ({
  kind: 'RecApp',
  fn,
  arg,
  span,
});

export const kRecLam = (domain: KTerm, body: KRecExpr, paramName?: string, span?: SourceSpan): KRecExpr => ({
  kind: 'RecLam',
  paramName,
  domain,
  body,
  span,
});

/**
 * Translates a structurally recursive function over a simple inductive family into a pure
 * kernel `elim` application ([TRAN-REC-001]).
 *
 * - Every recursive call `RecCall(fnName, arg)` MUST pass an immediate structural subterm
 *   (one of the constructor's recursive arguments `a_k`), which is rewritten to `ih_k`.
 * - Any non-decreasing call (e.g. `f(succ n)` or `f(zero)` on a non-subterm) fails with `E6002`.
 * - Missing constructor cases fail with `E4020`.
 * - Independently type-checks the generated kernel term via `checkType` ([TRAN-REC-004]).
 */
export function translateStructuralRec(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  spec: KStructRecSpec,
  options: KernelCheckOptions = {},
): KTerm {
  const span = spanOf(spec.span);
  const block = env.inductives.get(spec.blockName);
  if (!block) {
    throw new DeduktDiagnosticError('E6003', span, `unknown inductive block '${spec.blockName}'`);
  }
  if (block.members.length !== 1) {
    throw new DeduktDiagnosticError(
      'E6003',
      span,
      `translateStructuralRec targets a single non-nested inductive family, got '${spec.blockName}'`,
    );
  }

  const levels = spec.levels ?? [];
  const pArgs = spec.paramArgs ?? [];
  const P = block.decl.params.length;
  const fam = block.decl.families[0];
  const indType = kApps(kInd(fam.name, levels), ...pArgs);

  const levelMap = new Map<string, KLevel>();
  for (let i = 0; i < block.decl.levelParams.length; i++) {
    levelMap.set(block.decl.levelParams[i], levels[i]);
  }

  const branchByCon = new Map<string, KStructRecBranch>();
  for (const br of spec.branches) {
    branchByCon.set(br.conName, br);
  }

  const methods: KTerm[] = [];
  for (const mc of block.memberConstructors) {
    const br = branchByCon.get(mc.conName);
    if (!br) {
      throw new DeduktDiagnosticError(
        'E4020',
        span,
        `[TRAN-WHEN-001] missing branch for constructor '${mc.sourceIndName}.${mc.conName}' in '${spec.fnName}'`,
      );
    }

    const A = mc.args.length;
    const H = mc.recArgs.length;

    const argBinders: KParamBinder[] = mc.args.map((arg, k) => ({
      name: arg.name,
      type: substTerm((n) => {
        if (n < k) return kVar(n);
        const pOff = n - k;
        return shiftTerm(k, pArgs[P - 1 - pOff]);
      }, substTermLevels(arg.type, levelMap)),
    }));

    const ihBinders: KParamBinder[] = mc.recArgs.map((_, hi) => ({
      name: `ih_${hi}`,
      type: shiftTerm(A + hi, spec.returnType),
    }));

    // Map from constructor arg index `k` (in `0..A-1`, where in `br.body` it is `Var(A - 1 - k)`)
    // to its IH de Bruijn index in `methodCtx` (`H - 1 - hi`).
    const argIdxToIhIdx = new Map<number, number>();
    for (let hi = 0; hi < H; hi++) {
      argIdxToIhIdx.set(mc.recArgs[hi].argIndex, H - 1 - hi);
    }

    const rewriteExpr = (e: KRecExpr, extraDepth: number): KTerm => {
      switch (e.kind) {
        case 'Core':
          // Shift `a_0..a_{A-1}` past the `H` IH binders inserted between `a` and `extraDepth`
          return shiftTerm(H, e.term, extraDepth);
        case 'RecApp':
          return kApp(rewriteExpr(e.fn, extraDepth), rewriteExpr(e.arg, extraDepth), e.span);
        case 'RecLam':
          return kLam(
            shiftTerm(H, e.domain, extraDepth),
            rewriteExpr(e.body, extraDepth + 1),
            e.paramName,
            e.span,
          );
        case 'RecCall': {
          if (e.targetFn !== spec.fnName) {
            throw new DeduktDiagnosticError(
              'E6002',
              spanOf(e.span ?? br.span ?? span),
              `[TRAN-REC-001] unexpected recursive call target '${e.targetFn}' in '${spec.fnName}'`,
            );
          }
          // Check if `e.arg` is an immediate structural subterm `Var(extraDepth + (A - 1 - k))`
          // where `k` is a recursive argument of `mc`!
          if (e.arg.kind === 'Var') {
            const rel = e.arg.index - extraDepth;
            if (rel >= 0 && rel < A) {
              const argIdx = A - 1 - rel;
              const ihIdx = argIdxToIhIdx.get(argIdx);
              if (ihIdx !== undefined) {
                return kVar(extraDepth + ihIdx, e.span);
              }
            }
          }
          throw new DeduktDiagnosticError(
            'E6002',
            spanOf(e.span ?? br.span ?? span),
            `[TRAN-REC-001] termination violation in '${spec.fnName}': recursive call argument '${formatKTerm(e.arg)}' is not a strictly smaller structural subterm of '${mc.conName}'`,
          );
        }
      }
    };

    const methodBody = rewriteExpr(br.body, 0);
    methods.push(wrapLamTelescope([...argBinders, ...ihBinders], methodBody));
  }

  const motive = kLam(indType, shiftTerm(1, spec.returnType), '_x');
  const fnTerm = kLam(
    indType,
    kApps(
      kElim(block.decl.name, spec.motiveSort, levels, 0, span),
      ...pArgs.map((pa) => shiftTerm(1, pa)),
      shiftTerm(1, motive),
      ...methods.map((m) => shiftTerm(1, m)),
      kVar(0),
    ),
    'x',
  );

  // Independently verify generated kernel term ([TRAN-REC-004]).
  try {
    checkType(env, univ, ctx, fnTerm, kArrow(indType, spec.returnType), options);
  } catch (err) {
    if (err instanceof DeduktDiagnosticError) {
      throw err;
    }
    throw err;
  }
  return fnTerm;
}

export const kWfCore = (term: KTerm): KWfBodyExpr => ({ kind: 'WfCore', term });

export const kWfCall = (arg: KTerm, decreasingProof?: KTerm, span?: SourceSpan): KWfBodyExpr => ({
  kind: 'WfCall',
  arg,
  decreasingProof,
  span,
});

export const kWfApp = (fn: KWfBodyExpr, arg: KWfBodyExpr, span?: SourceSpan): KWfBodyExpr => ({
  kind: 'WfApp',
  fn,
  arg,
  span,
});

export const kWfLam = (domain: KTerm, body: KWfBodyExpr, paramName?: string, span?: SourceSpan): KWfBodyExpr => ({
  kind: 'WfLam',
  paramName,
  domain,
  body,
  span,
});

/**
 * Translates well-founded recursion into accessibility induction via `elim_Acc`
 * ([TRAN-REC-003..004] & `lean/DeduKt/Inductive.lean` `wfFix`):
 *
 *   `f := λ x:A. elim_Acc A R (λ x _. B x) (λ x _ ih. b[f y ↦ ih y p_y]) x (wf x)`
 *
 * Failure to supply `wf`, any decreasing proof `p_y`, or kernel rejection of the
 * generated term emits `E6002` ([TRAN-REC-004]).
 */
export function translateWellFoundedRec(
  env: KernelEnv,
  univ: KernelUnivCtx,
  ctx: KCtx,
  spec: KWfRecSpec,
  options: KernelCheckOptions = {},
): KTerm {
  const span = spanOf(spec.span);

  if (!env.inductives.has('Acc')) {
    throw new DeduktDiagnosticError(
      'E6002',
      span,
      `[TRAN-REC-003] 'Acc' inductive family must be declared in Σ_g for well-founded recursion`,
    );
  }

  if (!spec.wfProof) {
    throw new DeduktDiagnosticError(
      'E6002',
      span,
      `[TRAN-REC-004] termination violation in '${spec.fnName}': missing well-foundedness proof wf : Π x. Acc R x`,
    );
  }

  const AccU = kInd('Acc', [spec.domainLevel]);
  const wfExpectedTy = kPi(
    spec.domain,
    kApps(AccU, shiftTerm(1, spec.domain), shiftTerm(1, spec.relation), kVar(0)),
    'x',
  );

  // Verify `wfProof : Π (x : A). Acc A R x` -> failure is E6002 ([TRAN-REC-004])
  try {
    checkType(env, univ, ctx, spec.wfProof, wfExpectedTy, options);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new DeduktDiagnosticError(
      'E6002',
      span,
      `[TRAN-REC-004] well-foundedness proof rejected by kernel in '${spec.fnName}': ${msg}`,
    );
  }

  // Rewrite `spec.body` (originally under `x : A` at #0) to live under
  // `x : A (#2), h : (Π y. R y x -> Acc A R y) (#1), ih : (Π y. R y x -> B y) (#0)`.
  // Any term originally referencing `#0` (x) or outer vars shifts by +2 (past `h` and `ih`)!
  const rewriteWf = (e: KWfBodyExpr, extraDepth: number): KTerm => {
    switch (e.kind) {
      case 'WfCore':
        return shiftTerm(2, e.term, extraDepth);
      case 'WfApp':
        return kApp(rewriteWf(e.fn, extraDepth), rewriteWf(e.arg, extraDepth), e.span);
      case 'WfLam':
        return kLam(
          shiftTerm(2, e.domain, extraDepth),
          rewriteWf(e.body, extraDepth + 1),
          e.paramName,
          e.span,
        );
      case 'WfCall': {
        if (!e.decreasingProof) {
          throw new DeduktDiagnosticError(
            'E6002',
            spanOf(e.span ?? span),
            `[TRAN-REC-004] termination violation in '${spec.fnName}': missing decreasing proof p_y : R y x for recursive call`,
          );
        }
        const shiftedY = shiftTerm(2, e.arg, extraDepth);
        const shiftedPy = shiftTerm(2, e.decreasingProof, extraDepth);
        // `ih` is at de Bruijn index `extraDepth`!
        return kApps(kVar(extraDepth, e.span), shiftedY, shiftedPy);
      }
    }
  };

  const stepBody = rewriteWf(spec.body, 0);

  // Build motive: λ (x : A) (_ : Acc A R x). B x
  const motive = kLam(
    spec.domain,
    kLam(
      kApps(AccU, shiftTerm(1, spec.domain), shiftTerm(1, spec.relation), kVar(0)),
      shiftTerm(1, spec.codomain),
      '_acc',
    ),
    'x',
  );

  // Build method: λ (x : A) (h : Π y:A. R y x -> Acc A R y) (ih : Π y:A. R y x -> B y). stepBody
  const hTy = kPi(
    shiftTerm(1, spec.domain),
    kArrow(
      kApps(shiftTerm(2, spec.relation), kVar(0), kVar(1)),
      kApps(AccU, shiftTerm(2, spec.domain), shiftTerm(2, spec.relation), kVar(0)),
    ),
    'y',
  );
  const ihTy = kPi(
    shiftTerm(2, spec.domain),
    kArrow(
      kApps(shiftTerm(3, spec.relation), kVar(0), kVar(2)),
      // B y: codomain has `x` at #0 and outer vars >= 1; here `y` is #0 and outer vars are >= 3
      shiftTerm(2, spec.codomain, 1),
    ),
    'y',
  );
  const method = kLam(spec.domain, kLam(hTy, kLam(ihTy, stepBody, 'ih'), '_h'), 'x');

  // Final term: λ (x : A). elim_Acc<u>@codomainSort A R motive method x (wf x)
  const fnTerm = kLam(
    spec.domain,
    kApps(
      kElim('Acc', spec.codomainSort, [spec.domainLevel], 0, span),
      shiftTerm(1, spec.domain),
      shiftTerm(1, spec.relation),
      shiftTerm(1, motive),
      shiftTerm(1, method),
      kVar(0),
      kApp(shiftTerm(1, spec.wfProof), kVar(0)),
    ),
    'x',
  );

  // [TRAN-REC-004]: Independently check the generated kernel term; kernel rejection -> E6002!
  const expectedFnTy = kPi(spec.domain, spec.codomain, 'x');
  try {
    checkType(env, univ, ctx, fnTerm, expectedFnTy, options);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new DeduktDiagnosticError(
      'E6002',
      span,
      `[TRAN-REC-004] generated Acc eliminator term rejected by kernel in '${spec.fnName}': ${msg}`,
    );
  }
  return fnTerm;
}
