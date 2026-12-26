import type { BlockExpr, ContextDecl, DefDecl, Expr, ModuleNode, Pattern, Stmt, TypeExpr, WhenExpr } from '../ast/index.ts';
import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { EMPTY_KCTX, K_LZERO, K_TYPE0, createEmptyKernelEnv, extendAssum, extendDef, kApp, kApps, kArrow, kCon, kConst, kElim, kExprType, kInd, kLam, kLet, kPair, kPi, kProd, kProp, kQuote, kSplice, kStar, kType, kUnit, kVar, shiftTerm, type KConstDecl, type KCtx, type KIndBlockDecl, type KIndConDecl, type KParamBinder, type KTerm, type KernelEnv } from './index.ts';
import { EMPTY_UNIV_CTX, checkType, declareConstant, declareInductiveBlock, inferType, isForbiddenRealOpName, type KernelCheckOptions } from './index.ts';
import { makeAccBlock, makeAndBlock, makeBoolBlock, makeDecidableBlock, makeEqBlock, makeExistsBlock, makeFalseBlock, makeListBlock, makeNatBlock, makeOrBlock, makeTrueBlock } from './index.ts';
import { kPatCon, kPatVar, kPatWild, kRecApp, kRecCall, kRecCore, translateStructuralRec, translateWhen, type KPattern, type KRecExpr, type KStructRecBranch, type KWhenBranch } from './index.ts';
import type { NameScope } from './NameScope.ts';
import type { KernelVerifyResult } from './KernelVerifyResult.ts';
import type { BridgeState } from './BridgeState.ts';

const IMPURE_BUILTINS: ReadonlySet<string> = new Set([
  'println',
  'print',
  'readLine',
  'panic',
  'throw',
]);

const MAX_UNARY_NAT_LIT = 64;

/**
 * Creates a fresh `KernelEnv` pre-populated with standard `DeduKt-CIC` inductives
 * (Ch. 24.6.4), primitive opaque types, and pure total helper constants (`Nat.add`, `Bool.not`).
 */
export function createProofKernelEnv(): KernelEnv {
  let env = createEmptyKernelEnv();
  for (const block of [
    makeTrueBlock(),
    makeFalseBlock(),
    makeAndBlock(),
    makeOrBlock(),
    makeExistsBlock(),
    makeEqBlock(),
    makeDecidableBlock(),
    makeAccBlock(),
    makeBoolBlock(),
    makeNatBlock(),
    makeListBlock(),
  ]) {
    env = declareInductiveBlock(env, block);
  }

  // Opaque primitive kernel types & logical Real axioms ([REAL-DEN-005])
  for (const primName of ['Int64', 'Int', 'Int32', 'Float64', 'Float32', 'String', 'Char', 'Real', 'Throwable']) {
    env = declareConstant(env, {
      name: primName,
      levelParams: [],
      constraints: [],
      type: kType(K_LZERO),
      transparent: false,
      isPure: true,
      isTotal: true,
    });
  }

  const Real = kConst('Real');
  env = declareConstant(env, {
    name: 'NonZero',
    levelParams: [],
    constraints: [],
    type: kArrow(Real, kProp()),
    transparent: false,
    isPure: true,
    isTotal: true,
  });
  env = declareConstant(env, {
    name: 'Real.div',
    levelParams: [],
    constraints: [],
    type: kPi(Real, kPi(Real, kArrow(kApp(kConst('NonZero'), kVar(0)), Real))),
    transparent: false,
    isPure: true,
    isTotal: true,
  });

  // Pure total kernel definitions for Bool.not and Nat.add (via eliminators)
  const Bool = kInd('Bool');
  const Nat = kInd('Nat');
  env = declareConstant(env, {
    name: 'Bool.not',
    levelParams: [],
    constraints: [],
    type: kArrow(Bool, Bool),
    value: kLam(
      Bool,
      kApps(kElim('Bool', K_TYPE0), kLam(Bool, Bool), kCon('Bool', 'false'), kCon('Bool', 'true'), kVar(0)),
      'b',
    ),
    transparent: true,
    isPure: true,
    isTotal: true,
  });
  env = declareConstant(env, {
    name: 'Nat.add',
    levelParams: [],
    constraints: [],
    type: kArrow(Nat, kArrow(Nat, Nat)),
    value: kLam(
      Nat,
      kLam(
        Nat,
        kApps(
          kElim('Nat', K_TYPE0),
          kLam(Nat, Nat),
          kVar(0),
          kLam(Nat, kLam(Nat, kApp(kCon('Nat', 'succ'), kVar(0)))),
          kVar(1),
        ),
        'n',
      ),
      'm',
    ),
    transparent: true,
    isPure: true,
    isTotal: true,
  });

  // Explicit O3 / [KERN-QUOTE-002] library helper: `lift : Π (A : Type 0). A -> Expr<A>`
  env = declareConstant(env, {
    name: 'lift',
    levelParams: [],
    constraints: [],
    type: kPi(kType(K_LZERO), kArrow(kVar(0), kExprType(kVar(0))), 'A'),
    transparent: false,
    isPure: true,
    isTotal: true,
  });

  return env;
}

function lookupScope(scope: NameScope, name: string): number {
  for (let i = 0; i < scope.length; i++) {
    if (scope[i] === name) return i;
  }
  return -1;
}

function natLitTerm(n: number, span?: SourceSpan): KTerm {
  let cur: KTerm = kCon('Nat', 'zero', [], span);
  for (let i = 0; i < n; i++) {
    cur = kApp(kCon('Nat', 'succ', [], span), cur, span);
  }
  return cur;
}

function lowerTypeExpr(state: BridgeState, scope: NameScope, te: TypeExpr): KTerm {
  switch (te.kind) {
    case 'UnitType':
      return kUnit(te.span);
    case 'NamedType': {
      const fullName = te.name.join('.');
      if (fullName === 'Any') {
        throw new DeduktDiagnosticError(
          'E6003',
          te.span,
          `[KERN-EXCL-001] 'Any' is not admissible in the proof kernel`,
        );
      }
      if (isForbiddenRealOpName(fullName)) {
        throw new DeduktDiagnosticError(
          'E6003',
          te.span,
          `[NUM-REAL-008] representation-dependent Real operation '${fullName}' is not admissible in the kernel`,
        );
      }
      if (fullName === 'Prop') return kProp(te.span);
      if (fullName === 'Unit') return kUnit(te.span);
      if (fullName === 'Type') return kType(K_LZERO, te.span);
      if (fullName === 'Expr') {
        if (te.typeArgs.length !== 1) {
          throw new DeduktDiagnosticError('E4002', te.span, `Expr expects 1 type argument`);
        }
        return kExprType(lowerTypeExpr(state, scope, te.typeArgs[0].type), te.span);
      }
      if (fullName === 'Tuple') {
        let acc: KTerm = kUnit(te.span);
        for (let i = te.typeArgs.length - 1; i >= 0; i--) {
          acc = kProd(lowerTypeExpr(state, scope, te.typeArgs[i].type), acc, te.typeArgs[i].span);
        }
        return acc;
      }

      const localIdx = lookupScope(scope, fullName);
      if (localIdx >= 0) {
        return kVar(localIdx, te.span);
      }

      if (state.pendingInds.has(fullName)) {
        const argTerms = te.typeArgs.map((ta) => lowerTypeExpr(state, scope, ta.type));
        return kApps(kInd(fullName, [], te.span), ...argTerms);
      }

      const famEntry = state.env.familyToBlock.get(fullName);
      if (famEntry) {
        const block = state.env.inductives.get(famEntry.blockName)!;
        const levels = block.decl.levelParams.map(() => K_LZERO);
        const argTerms = te.typeArgs.map((ta) => lowerTypeExpr(state, scope, ta.type));
        return kApps(kInd(fullName, levels, te.span), ...argTerms);
      }

      if (state.env.constants.has(fullName)) {
        const decl = state.env.constants.get(fullName)!;
        const levels = decl.levelParams.map(() => K_LZERO);
        const argTerms = te.typeArgs.map((ta) => lowerTypeExpr(state, scope, ta.type));
        return kApps(kConst(fullName, levels, te.span), ...argTerms);
      }

      throw new DeduktDiagnosticError(
        'E6003',
        te.span,
        `unknown kernel type '${fullName}'`,
      );
    }
    case 'FunctionType': {
      for (const ann of te.annotations) {
        if (ann.name === 'side' || ann.name === 'ffi') {
          throw new DeduktDiagnosticError(
            'E7001',
            ann.span,
            `[PROOF-KERN-002] effectful function annotation '@${ann.name}' is not admissible in the proof kernel`,
          );
        }
        if (ann.name === 'div' || ann.name === 'exn') {
          throw new DeduktDiagnosticError(
            'E6002',
            ann.span,
            `[PROOF-KERN-002] non-total function annotation '@${ann.name}' is not admissible in the proof kernel`,
          );
        }
      }
      if (te.params.length === 0) {
        return kArrow(kUnit(te.span), lowerTypeExpr(state, scope, te.returnType), te.span);
      }
      const paramTypes: { name: string | null; type: KTerm; span: SourceSpan }[] = [];
      let curScope = scope;
      for (const p of te.params) {
        const pTy = lowerTypeExpr(state, curScope, p.type);
        paramTypes.push({ name: p.name, type: pTy, span: p.span });
        curScope = [p.name, ...curScope];
      }
      let acc = lowerTypeExpr(state, curScope, te.returnType);
      for (let i = paramTypes.length - 1; i >= 0; i--) {
        acc = kPi(paramTypes[i].type, acc, paramTypes[i].name ?? undefined, paramTypes[i].span);
      }
      return acc;
    }
    case 'ProductType': {
      let acc: KTerm = kUnit(te.span);
      for (let i = te.fields.length - 1; i >= 0; i--) {
        const fTy = lowerTypeExpr(state, scope, te.fields[i]);
        acc = kProd(fTy, acc, te.fields[i].span);
      }
      return acc;
    }
    case 'SumType':
      throw new DeduktDiagnosticError(
        'E6003',
        te.span,
        `anonymous sum types must be declared as 'sealed' inductive blocks in the proof kernel`,
      );
  }
}

function lowerExpr(
  state: BridgeState,
  ctx: KCtx,
  scope: NameScope,
  expr: Expr,
  expectedType?: KTerm,
  inQuote = false,
): KTerm {
  switch (expr.kind) {
    case 'BoolLit':
      return kCon('Bool', expr.value ? 'true' : 'false', [], expr.span);
    case 'UnitLit':
      return kStar(expr.span);
    case 'IntLit': {
      const n = Number(expr.value);
      if (expr.value < 0n || n > MAX_UNARY_NAT_LIT) {
        throw new DeduktDiagnosticError(
          'E6003',
          expr.span,
          `integer literal '${expr.raw}' exceeds kernel unary Nat literal bound (${MAX_UNARY_NAT_LIT})`,
        );
      }
      return natLitTerm(n, expr.span);
    }
    case 'FloatLit':
    case 'CharLit':
    case 'StringLit':
      throw new DeduktDiagnosticError(
        'E6003',
        expr.span,
        `[KERN-EXCL-001] literal kind '${expr.kind}' is not a primitive DeduKt-CIC kernel term`,
      );
    case 'Ident': {
      if (isForbiddenRealOpName(expr.name)) {
        throw new DeduktDiagnosticError(
          'E6003',
          expr.span,
          `[NUM-REAL-008] representation-dependent Real operation '${expr.name}' is not admissible in the kernel`,
        );
      }
      if (IMPURE_BUILTINS.has(expr.name)) {
        throw new DeduktDiagnosticError(
          'E7001',
          expr.span,
          `[PROOF-KERN-002] impure builtin '${expr.name}' is not admissible in the proof kernel`,
        );
      }
      const idx = lookupScope(scope, expr.name);
      if (idx >= 0) {
        return kVar(idx, expr.span);
      }
      const ctor = state.ctorLookup.get(expr.name);
      if (ctor) {
        return kCon(ctor.indName, ctor.conName, [], expr.span);
      }
      if (expr.name === '+') return kConst('Nat.add', [], expr.span);
      if (expr.name === '!') return kConst('Bool.not', [], expr.span);
      if (state.env.constants.has(expr.name)) {
        return kConst(expr.name, [], expr.span);
      }
      if (state.env.familyToBlock.has(expr.name)) {
        return kInd(expr.name, [], expr.span);
      }
      throw new DeduktDiagnosticError(
        'E6003',
        expr.span,
        `unknown kernel identifier '${expr.name}'`,
      );
    }
    case 'LambdaExpr': {
      if (expr.params.length === 0) {
        const body = lowerExpr(
          state,
          extendAssum(ctx, kUnit(expr.span), '_'),
          [null, ...scope],
          expr.body,
          undefined,
          inQuote,
        );
        return kLam(kUnit(expr.span), body, '_', expr.span);
      }
      const loweredParams: { name: string | null; type: KTerm; span: SourceSpan }[] = [];
      let curCtx = ctx;
      let curScope = scope;
      for (const p of expr.params) {
        const pTy = lowerTypeExpr(state, curScope, p.type);
        loweredParams.push({ name: p.name, type: pTy, span: p.span });
        curCtx = extendAssum(curCtx, pTy, p.name ?? undefined);
        curScope = [p.name, ...curScope];
      }
      let acc = lowerExpr(state, curCtx, curScope, expr.body, undefined, inQuote);
      for (let i = loweredParams.length - 1; i >= 0; i--) {
        acc = kLam(loweredParams[i].type, acc, loweredParams[i].name ?? undefined, loweredParams[i].span);
      }
      return acc;
    }
    case 'BlockExpr':
      return lowerBlockExpr(state, ctx, scope, expr, expectedType, inQuote);
    case 'CallExpr': {
      if (expr.callee.kind === 'Ident') {
        if (isForbiddenRealOpName(expr.callee.name)) {
          throw new DeduktDiagnosticError(
            'E6003',
            expr.callee.span,
            `[NUM-REAL-008] representation-dependent Real operation '${expr.callee.name}' is not admissible in the kernel`,
          );
        }
        if (IMPURE_BUILTINS.has(expr.callee.name)) {
          throw new DeduktDiagnosticError(
            'E7001',
            expr.callee.span,
            `[PROOF-KERN-002] impure call '${expr.callee.name}' is not admissible in the proof kernel`,
          );
        }
      }
      if (expr.callee.kind === 'Ident' && expr.callee.name === 'lift' && expr.args.length === 1) {
        const argTerm = lowerExpr(state, ctx, scope, expr.args[0].value, undefined, inQuote);
        const argTy = inferType(state.env, state.univ, ctx, argTerm, state.options);
        return kApps(kConst('lift', [], expr.callee.span), argTy, argTerm);
      }
      const fn = lowerExpr(state, ctx, scope, expr.callee, undefined, inQuote);
      const args = expr.args.map((a) => lowerExpr(state, ctx, scope, a.value, undefined, inQuote));
      if (args.length === 0) {
        // Zero-arg constructor vs zero-arg function call
        if (fn.kind === 'Con') return fn;
        return kApp(fn, kStar(expr.span), expr.span);
      }
      return kApps(fn, ...args);
    }
    case ('UnaryExpr' as string): {
      const u = expr as any;
      const operand = lowerExpr(state, ctx, scope, u.operand, undefined, inQuote);
      if (u.op === '!') {
        return kApp(kConst('Bool.not', [], u.span), operand, u.span);
      }
      throw new DeduktDiagnosticError('E6003', u.span, `unsupported unary operator '${u.op}' in kernel`);
    }
    case ('BinaryExpr' as string): {
      const b = expr as any;
      const lhs = lowerExpr(state, ctx, scope, b.left, undefined, inQuote);
      const rhs = lowerExpr(state, ctx, scope, b.right, undefined, inQuote);
      if (b.op === '+') {
        return kApps(kConst('Nat.add', [], b.span), lhs, rhs);
      }
      throw new DeduktDiagnosticError('E6003', b.span, `unsupported binary operator '${b.op}' in kernel`);
    }
    case 'IfExpr': {
      if (!expr.elseBranch) {
        throw new DeduktDiagnosticError('E4020', expr.span, `if expression in proof kernel requires an else branch`);
      }
      const cond = lowerExpr(state, ctx, scope, expr.cond, kInd('Bool'), inQuote);
      const thenT = lowerExpr(state, ctx, scope, expr.thenBranch, expectedType, inQuote);
      const elseT = lowerExpr(state, ctx, scope, expr.elseBranch, expectedType, inQuote);
      const resTy = expectedType ?? inferType(state.env, state.univ, ctx, thenT, state.options);
      return translateWhen(
        state.env,
        state.univ,
        ctx,
        {
          scrutinee: cond,
          resultType: resTy,
          motiveSort: K_TYPE0,
          branches: [
            { pattern: kPatCon('Bool', 'true'), body: thenT, span: expr.thenBranch.span },
            { pattern: kPatCon('Bool', 'false'), body: elseT, span: expr.elseBranch.span },
          ],
          span: expr.span,
        },
        state.options,
      );
    }
    case 'WhenExpr':
      return lowerWhenExpr(state, ctx, scope, expr, expectedType);
    case 'QuoteExpr': {
      // Lower quote body: enclosing locals produce raw de Bruijn Vars >= localDepth,
      // which kernel_check.ts rejects with E6003 ([KERN-QUOTE-002])!
      // Inside `quote`, internal binders start at 0, while outer scope sits at >= localDepth.
      const body = lowerExpr(state, ctx, scope, expr.inner, undefined, true);
      return kQuote(body, expr.span);
    }
    case 'SpliceExpr': {
      const inner = lowerExpr(state, ctx, scope, expr.metaExpr, undefined, false);
      return kSplice(inner, expr.span);
    }
    case 'TupleExpr': {
      let acc: KTerm = kStar(expr.span);
      let accTy: KTerm = kUnit(expr.span);
      for (let i = expr.elements.length - 1; i >= 0; i--) {
        const el = lowerExpr(state, ctx, scope, expr.elements[i], undefined, inQuote);
        const elTy = inferType(state.env, state.univ, ctx, el, state.options);
        const sigTy = kProd(elTy, accTy, expr.elements[i].span);
        acc = kPair(sigTy, el, acc, expr.elements[i].span);
        accTy = sigTy;
      }
      return acc;
    }
    case 'TryExpr':
    case 'ThrowExpr':
      throw new DeduktDiagnosticError(
        'E6003',
        expr.span,
        `[KERN-EXCL-001] exceptions ('throw') are not admissible in the proof kernel`,
      );
    case 'ReturnExpr':
      throw new DeduktDiagnosticError(
        'E6003',
        expr.span,
        `[KERN-EXCL-001] early 'return' is not admissible in the proof kernel`,
      );
    case 'InspectionExpr':
      throw new DeduktDiagnosticError(
        'E4053',
        expr.span,
        `[NOT-INSP-001] compile-time operator inspection is not admissible in the proof kernel`,
      );
    default:
      throw new DeduktDiagnosticError(
        'E6003',
        expr.span,
        `[KERN-EXCL-001] construct '${expr.kind}' is not admissible in the proof kernel`,
      );
  }
}

function lowerBlockExpr(
  state: BridgeState,
  ctx: KCtx,
  scope: NameScope,
  block: BlockExpr,
  expectedType?: KTerm,
  inQuote = false,
): KTerm {
  return lowerStmtsAndResult(state, ctx, scope, block.stmts, 0, block.result, expectedType, inQuote);
}

function lowerStmtsAndResult(
  state: BridgeState,
  ctx: KCtx,
  scope: NameScope,
  stmts: readonly Stmt[],
  idx: number,
  result: Expr,
  expectedType?: KTerm,
  inQuote = false,
): KTerm {
  if (idx >= stmts.length) {
    return lowerExpr(state, ctx, scope, result, expectedType, inQuote);
  }
  const st = stmts[idx];
  switch (st.kind) {
    case 'MutBind':
      throw new DeduktDiagnosticError(
        'E6003',
        st.span,
        `[KERN-EXCL-001] mutable binding 'mut ${st.name}' is not admissible in the proof kernel`,
      );
    case 'ValBind': {
      const valTy = st.typeAnn ? lowerTypeExpr(state, scope, st.typeAnn) : undefined;
      const valTerm = lowerExpr(state, ctx, scope, st.init, valTy, inQuote);
      const inferredTy = valTy ?? inferType(state.env, state.univ, ctx, valTerm, state.options);
      const nextCtx = extendDef(ctx, inferredTy, valTerm, st.name);
      const nextScope: NameScope = [st.name, ...scope];
      const rest = lowerStmtsAndResult(
        state,
        nextCtx,
        nextScope,
        stmts,
        idx + 1,
        result,
        expectedType ? shiftTerm(1, expectedType) : undefined,
        inQuote,
      );
      return kLet(inferredTy, valTerm, rest, st.name, st.span);
    }
    case 'ExprStmt': {
      const eTerm = lowerExpr(state, ctx, scope, st.expr, undefined, inQuote);
      const eTy = inferType(state.env, state.univ, ctx, eTerm, state.options);
      const rest = lowerStmtsAndResult(
        state,
        extendDef(ctx, eTy, eTerm, '_'),
        [null, ...scope],
        stmts,
        idx + 1,
        result,
        expectedType ? shiftTerm(1, expectedType) : undefined,
        inQuote,
      );
      return kLet(eTy, eTerm, rest, '_', st.span);
    }
    case 'ThrowExpr':
      throw new DeduktDiagnosticError(
        'E6003',
        st.span,
        `[KERN-EXCL-001] exceptions ('throw') are not admissible in the proof kernel`,
      );
    case 'ReturnExpr':
      throw new DeduktDiagnosticError(
        'E6003',
        st.span,
        `[KERN-EXCL-001] early 'return' is not admissible in the proof kernel`,
      );
    default:
      throw new DeduktDiagnosticError(
        'E6003',
        st.span,
        `[KERN-EXCL-001] statement '${st.kind}' is not admissible in the proof kernel`,
      );
  }
}

function lowerSurfacePattern(
  state: BridgeState,
  scrutIndName: string,
  pat: Pattern,
  boundNames: string[],
): KPattern {
  switch (pat.kind) {
    case 'WildPat':
      return kPatWild(pat.span);
    case 'LitPat':
      if (pat.literal.kind === 'BoolLit') {
        return kPatCon('Bool', pat.literal.value ? 'true' : 'false', [], pat.span);
      }
      if (pat.literal.kind === 'IntLit' && pat.literal.value === 0n) {
        return kPatCon('Nat', 'zero', [], pat.span);
      }
      throw new DeduktDiagnosticError(
        'E6003',
        pat.span,
        `unsupported literal pattern in proof kernel`,
      );
    case 'BinderOrConstPat': {
      const ctor = state.ctorLookup.get(pat.name);
      if (ctor && ctor.indName === scrutIndName && ctor.arity === 0) {
        return kPatCon(ctor.indName, ctor.conName, [], pat.span);
      }
      // Also check direct constructor name on scrutIndName
      if (state.env.conToBlock.has(`${scrutIndName}.${pat.name}`)) {
        return kPatCon(scrutIndName, pat.name, [], pat.span);
      }
      boundNames.push(pat.name);
      return kPatVar(pat.name, pat.span);
    }
    case 'DestructPat': {
      const rawName = pat.ctor.join('.');
      const ctor = state.ctorLookup.get(rawName);
      const indName = ctor ? ctor.indName : scrutIndName;
      const conName = ctor ? ctor.conName : rawName;
      const subPatterns = pat.subpats.map((sp) => lowerSurfacePattern(state, indName, sp, boundNames));
      return kPatCon(indName, conName, subPatterns, pat.span);
    }
    default:
      throw new DeduktDiagnosticError(
        'E6003',
        pat.span,
        `[KERN-EXCL-001] pattern kind '${pat.kind}' is not admissible in the proof kernel`,
      );
  }
}

function lowerWhenExpr(
  state: BridgeState,
  ctx: KCtx,
  scope: NameScope,
  expr: WhenExpr,
  expectedType?: KTerm,
): KTerm {
  if (!expr.scrutinee) throw new DeduktDiagnosticError('E6003', expr.span, 'subjectless when not admissible in proof kernel');
  const scrut = lowerExpr(state, ctx, scope, expr.scrutinee);
  const scrutTy = inferType(state.env, state.univ, ctx, scrut, state.options);
  const scrutIndName = scrutTy.kind === 'Ind' ? scrutTy.name : '';

  const kBranches: KWhenBranch[] = [];
  let inferredResTy = expectedType;

  for (const br of expr.branches) {
    if (br.isElse) {
      const body = lowerExpr(state, ctx, scope, br.body, inferredResTy);
      if (!inferredResTy) inferredResTy = inferType(state.env, state.univ, ctx, body, state.options);
      kBranches.push({ pattern: kPatWild(br.span), body, span: br.span });
      continue;
    }
    for (const pat of br.patterns) {
      const boundNames: string[] = [];
      const kPat = lowerSurfacePattern(state, scrutIndName, pat, boundNames);
      let brScope = scope;
      let brCtx = ctx;
      for (const bn of boundNames) {
        brScope = [bn, ...brScope];
        brCtx = extendAssum(brCtx, scrutTy, bn);
      }
      const guard = br.guard ? lowerExpr(state, brCtx, brScope, br.guard, kInd('Bool')) : undefined;
      const body = lowerExpr(
        state,
        brCtx,
        brScope,
        br.body,
        inferredResTy ? shiftTerm(boundNames.length, inferredResTy) : undefined,
      );
      if (!inferredResTy) {
        const rawTy = inferType(state.env, state.univ, brCtx, body, state.options);
        inferredResTy = boundNames.length > 0 ? shiftTerm(-boundNames.length, rawTy) : rawTy;
      }
      kBranches.push({ pattern: kPat, guard, body, span: br.span });
    }
  }

  if (!inferredResTy) {
    throw new DeduktDiagnosticError('E4020', expr.span, `empty when expression in proof kernel`);
  }

  return translateWhen(
    state.env,
    state.univ,
    ctx,
    {
      scrutinee: scrut,
      resultType: inferredResTy,
      motiveSort: K_TYPE0,
      branches: kBranches,
      span: expr.span,
    },
    state.options,
  );
}

/** Checks whether an expression references identifier `targetName` freely. */
function exprMentionsIdent(expr: Expr, targetName: string): boolean {
  switch (expr.kind) {
    case 'Ident':
      return expr.name === targetName;
    case 'CallExpr':
      return (
        exprMentionsIdent(expr.callee, targetName) ||
        expr.args.some((a) => exprMentionsIdent(a.value, targetName))
      );
    case 'BlockExpr':
      return (
        expr.stmts.some((s) =>
          s.kind === 'ValBind' || s.kind === 'MutBind'
            ? exprMentionsIdent(s.init, targetName)
            : s.kind === 'ExprStmt'
              ? exprMentionsIdent(s.expr, targetName)
              : false,
        ) || exprMentionsIdent(expr.result, targetName)
      );
    case 'LambdaExpr':
      return exprMentionsIdent(expr.body, targetName);
    case 'IfExpr':
      return (
        exprMentionsIdent(expr.cond, targetName) ||
        exprMentionsIdent(expr.thenBranch, targetName) ||
        (expr.elseBranch ? exprMentionsIdent(expr.elseBranch, targetName) : false)
      );
    case 'WhenExpr':
      return (
        (expr.scrutinee ? exprMentionsIdent(expr.scrutinee, targetName) : false) ||
        expr.branches.some(
          (b) =>
            exprMentionsIdent(b.body, targetName) ||
            (b.guard ? exprMentionsIdent(b.guard, targetName) : false),
        )
      );
    case ('UnaryExpr' as string):
      return exprMentionsIdent((expr as any).operand, targetName);
    case ('BinaryExpr' as string):
      return exprMentionsIdent((expr as any).left, targetName) || exprMentionsIdent((expr as any).right, targetName);
    case 'QuoteExpr':
      return exprMentionsIdent(expr.inner, targetName);
    case 'SpliceExpr':
      return exprMentionsIdent(expr.metaExpr, targetName);
    case 'TupleExpr':
      return expr.elements.some((e) => exprMentionsIdent(e, targetName));
    default:
      return false;
  }
}

/** Lowers a branch body inside a structurally recursive `DefDecl` into `KRecExpr`. */
function lowerRecBody(
  state: BridgeState,
  ctx: KCtx,
  scope: NameScope,
  fnName: string,
  expr: Expr,
): KRecExpr {
  if (expr.kind === 'BlockExpr' && expr.stmts.length === 0) {
    return lowerRecBody(state, ctx, scope, fnName, expr.result);
  }
  if (expr.kind === 'CallExpr' && expr.callee.kind === 'Ident' && expr.callee.name === fnName) {
    if (expr.args.length !== 1) {
      throw new DeduktDiagnosticError(
        'E6002',
        expr.span,
        `structural recursive call '${fnName}' expects 1 decreasing argument`,
      );
    }
    const argTerm = lowerExpr(state, ctx, scope, expr.args[0].value);
    return kRecCall(fnName, argTerm, expr.span);
  }
  if (expr.kind === 'CallExpr') {
    const fnRec = lowerRecBody(state, ctx, scope, fnName, expr.callee);
    let acc = fnRec;
    for (const a of expr.args) {
      acc = kRecApp(acc, lowerRecBody(state, ctx, scope, fnName, a.value), expr.span);
    }
    return acc;
  }
  const anyExpr = expr as any;
  if (anyExpr.kind === 'BinaryExpr' && anyExpr.op === '+') {
    return kRecApp(
      kRecApp(kRecCore(kConst('Nat.add', [], anyExpr.span)), lowerRecBody(state, ctx, scope, fnName, anyExpr.left)),
      lowerRecBody(state, ctx, scope, fnName, anyExpr.right),
      anyExpr.span,
    );
  }
  if (anyExpr.kind === 'UnaryExpr' && anyExpr.op === '!') {
    return kRecApp(kRecCore(kConst('Bool.not', [], anyExpr.span)), lowerRecBody(state, ctx, scope, fnName, anyExpr.operand), anyExpr.span);
  }
  return kRecCore(lowerExpr(state, ctx, scope, expr));
}

/**
 * Verifies an entire elaborated/resolved `ModuleNode` inside the independent `DeduKt-CIC`
 * trusted proof kernel ([PROOF-KERN-001..004], [KERN-EXCL-001..002]).
 */

/**
 * M17: Verifies a topologically ordered sequence of modules (imported
 * dependencies first, entry module last) in the DeduKt-CIC proof kernel.
 * Imported modules contribute their declarations only (never their scripts per
 * `[EXEC-RUN-003]`); the entry module contributes both declarations and script.
 */
export function verifyModulesInKernel(
  modules: readonly ModuleNode[],
  options: KernelCheckOptions = {},
): KernelVerifyResult {
  if (modules.length === 0) {
    return { env: createProofKernelEnv(), verifiedInductives: [], verifiedConstants: [] };
  }
  if (modules.length === 1) {
    return verifyModuleInKernel(modules[0], options);
  }
  const entry = modules[modules.length - 1];
  const combinedDecls = [];
  for (let i = 0; i < modules.length - 1; i++) {
    for (const d of modules[i].decls) {
      if (d.kind === 'UsingDecl') continue;
      combinedDecls.push(d);
    }
    for (const st of modules[i].script) {
      if (st.kind === 'DeclStmt') {
        if (st.decl.kind !== 'UsingDecl') combinedDecls.push(st.decl);
      } else if (st.kind === 'ValBind' || st.kind === 'MutBind') {
        const asDef: DefDecl = {
          kind: 'DefDecl',
          name: st.name,
          isLocal: st.isLocal,
          isMut: st.kind === 'MutBind',
          annotations: [],
          genericParams: [],
          constraints: [],
          typeAnn: st.typeAnn,
          init: st.init,
          span: st.span,
        };
        combinedDecls.push(asDef);
      }
    }
  }
  for (const d of entry.decls) {
    if (d.kind === 'UsingDecl') continue;
    combinedDecls.push(d);
  }
  const combined: ModuleNode = {
    ...entry,
    decls: combinedDecls,
    script: entry.script,
  };
  return verifyModuleInKernel(combined, options);
}

export function verifyModuleInKernel(
  mod: ModuleNode,
  options: KernelCheckOptions = {},
): KernelVerifyResult {
  const state: BridgeState = {
    env: createProofKernelEnv(),
    univ: EMPTY_UNIV_CTX,
    options,
    ctorLookup: new Map(),
    pendingInds: new Set(),
  };

  // Register built-in constructors in ctorLookup for surface convenience
  state.ctorLookup.set('true', { indName: 'Bool', conName: 'true', arity: 0 });
  state.ctorLookup.set('false', { indName: 'Bool', conName: 'false', arity: 0 });
  state.ctorLookup.set('zero', { indName: 'Nat', conName: 'zero', arity: 0 });
  state.ctorLookup.set('succ', { indName: 'Nat', conName: 'succ', arity: 1 });

  const verifiedInductives: string[] = [];
  const verifiedConstants: string[] = [];

  // Collect all declarations from mod.decls AND any DeclStmt inside mod.script
  const allDecls = [...mod.decls];
  const nonDeclScript: Stmt[] = [];
  for (const st of mod.script) {
    if (st.kind === 'DeclStmt') {
      allDecls.push(st.decl);
    } else {
      nonDeclScript.push(st);
    }
  }

  // Index ContextDecls by name so SealedDecls can collect their variant fields
  const contextByName = new Map<string, ContextDecl>();
  const sealedVariantNames = new Set<string>();
  for (const d of allDecls) {
    if (d.kind === 'ContextDecl') {
      contextByName.set(d.name, d);
    } else if (d.kind === 'SealedDecl') {
      for (const v of d.variants) {
        sealedVariantNames.add(v.name.join('.'));
      }
    }
  }

  // Helper to extract immutable field binders from a ContextDecl (rejecting `mut` with E6003!)
  const extractContextFields = (ctxDecl: ContextDecl): KParamBinder[] => {
    const fields: KParamBinder[] = [];
    for (const m of ctxDecl.members) {
      if (m.kind === 'MutBind' || (m.kind === 'AbstractDecl' && m.isMut) || (m.kind === 'DefDecl' && m.isMut)) {
        throw new DeduktDiagnosticError(
          'E6003',
          m.span,
          `[KERN-EXCL-001] mutable field in context '${ctxDecl.name}' is not admissible in the proof kernel`,
        );
      }
      if (m.kind === 'AbstractDecl') {
        const typeConstraint = m.constraints.find((c) => c.op === ':');
        if (!typeConstraint || typeConstraint.types.length === 0) {
          throw new DeduktDiagnosticError('E4001', m.span, `field in '${ctxDecl.name}' requires an explicit type`);
        }
        const fTy = lowerTypeExpr(state, [], typeConstraint.types[0]);
        for (const fName of m.names) {
          fields.push({ name: fName, type: fTy });
        }
      }
    }
    return fields;
  };

  // Pass 1: Lower SealedDecls & standalone ContextDecls into kernel inductive blocks
  for (const d of allDecls) {
    if (d.kind === 'SealedDecl') {
      state.pendingInds.add(d.name);
      const constructors: KIndConDecl[] = [];
      for (const vRef of d.variants) {
        const vName = vRef.name.join('.');
        const ctxDecl = contextByName.get(vName);
        const args = ctxDecl ? extractContextFields(ctxDecl) : [];
        constructors.push({
          name: vName,
          familyName: d.name,
          args,
          resultIndices: [],
          span: vRef.span,
        });
      }
      const blockDecl: KIndBlockDecl = {
        name: d.name,
        levelParams: [],
        constraints: [],
        params: [],
        families: [{ name: d.name, indices: [], sort: K_TYPE0, span: d.span }],
        constructors,
        span: d.span,
      };
      state.env = declareInductiveBlock(state.env, blockDecl, options);
      state.pendingInds.delete(d.name);
      verifiedInductives.push(d.name);
      for (const c of constructors) {
        state.ctorLookup.set(c.name, { indName: d.name, conName: c.name, arity: c.args.length });
      }
    }
  }

  for (const d of allDecls) {
    if (d.kind === 'ContextDecl' && !sealedVariantNames.has(d.name)) {
      state.pendingInds.add(d.name);
      const args = extractContextFields(d);
      const blockDecl: KIndBlockDecl = {
        name: d.name,
        levelParams: [],
        constraints: [],
        params: [],
        families: [{ name: d.name, indices: [], sort: K_TYPE0, span: d.span }],
        constructors: [{ name: d.name, familyName: d.name, args, resultIndices: [], span: d.span }],
        span: d.span,
      };
      state.env = declareInductiveBlock(state.env, blockDecl, options);
      state.pendingInds.delete(d.name);
      verifiedInductives.push(d.name);
      state.ctorLookup.set(d.name, { indName: d.name, conName: d.name, arity: args.length });
    }
  }

  // Pass 2: Lower & kernel-verify DefDecls
  for (const d of allDecls) {
    if (d.kind === 'NotationDecl' || d.kind === 'UsingDecl' || d.kind === 'ContextDecl' || d.kind === 'SealedDecl') {
      continue;
    }
    if (d.kind === 'AbstractDecl') {
      if (d.isMut) {
        throw new DeduktDiagnosticError('E6003', d.span, `[KERN-EXCL-001] mutable declaration not admissible in proof kernel`);
      }
      const typeConstraint = d.constraints.find((c) => c.op === ':');
      if (!typeConstraint || typeConstraint.types.length === 0) continue;
      const axTy = lowerTypeExpr(state, [], typeConstraint.types[0]);
      for (const name of d.names) {
        state.env = declareConstant(
          state.env,
          {
            name,
            levelParams: [],
            constraints: [],
            type: axTy,
            transparent: false,
            isPure: true,
            isTotal: true,
            span: d.span,
          },
          options,
        );
        verifiedConstants.push(name);
      }
      continue;
    }
    if (d.kind === 'DefDecl') {
      verifyDefDecl(state, d, verifiedConstants);
    }
  }

  // Pass 3: Verify script statements in kernel
  if (nonDeclScript.length > 0) {
    let ctx: KCtx = EMPTY_KCTX;
    let scope: NameScope = [];
    for (const st of nonDeclScript) {
      if (st.kind === 'MutBind') {
        throw new DeduktDiagnosticError(
          'E6003',
          st.span,
          `[KERN-EXCL-001] mutable script binding 'mut ${st.name}' is not admissible in the proof kernel`,
        );
      }
      if (st.kind === 'ValBind') {
        const valTy = st.typeAnn ? lowerTypeExpr(state, scope, st.typeAnn) : undefined;
        const valTerm = lowerExpr(state, ctx, scope, st.init, valTy);
        const inferred = valTy ?? inferType(state.env, state.univ, ctx, valTerm, options);
        if (valTy) checkType(state.env, state.univ, ctx, valTerm, valTy, options);
        ctx = extendDef(ctx, inferred, valTerm, st.name);
        scope = [st.name, ...scope];
      } else if (st.kind === 'ExprStmt') {
        const eTerm = lowerExpr(state, ctx, scope, st.expr);
        inferType(state.env, state.univ, ctx, eTerm, options);
      } else if (st.kind === 'ThrowExpr' || st.kind === 'ReturnExpr') {
        throw new DeduktDiagnosticError(
          'E6003',
          st.span,
          `[KERN-EXCL-001] '${st.kind}' is not admissible in the proof kernel`,
        );
      }
    }
  }

  return {
    env: state.env,
    verifiedInductives,
    verifiedConstants,
  };
}

function verifyDefDecl(
  state: BridgeState,
  decl: DefDecl,
  verifiedConstants: string[],
): void {
  if (decl.isMut) {
    throw new DeduktDiagnosticError(
      'E6003',
      decl.span,
      `[KERN-EXCL-001] mutable definition 'mut ${decl.name}' is not admissible in the proof kernel`,
    );
  }

  const isOpaque = decl.annotations.some((a) => a.name === 'opaque');
  const isSelfRecursive = exprMentionsIdent(decl.init, decl.name);

  let kTypeTerm: KTerm;
  let kValTerm: KTerm;

  if (decl.typeAnn && decl.typeAnn.kind === 'FunctionType' && decl.init.kind !== 'LambdaExpr') {
    const fnTy = decl.typeAnn;
    kTypeTerm = lowerTypeExpr(state, [], fnTy);

    if (isSelfRecursive) {
      // Must be structurally recursive on a single inductive parameter via `when` ([TRAN-REC-001], E6002)
      if (fnTy.params.length !== 1) {
        throw new DeduktDiagnosticError(
          'E6002',
          decl.span,
          `[TRAN-REC-004] recursive definition '${decl.name}' requires structural descent on an inductive parameter`,
        );
      }
      const p0 = fnTy.params[0];
      const p0Ty = lowerTypeExpr(state, [], p0.type);
      const retTy = lowerTypeExpr(state, [p0.name], fnTy.returnType);
      const bodyExpr =
        decl.init.kind === 'BlockExpr' && decl.init.stmts.length === 0 ? decl.init.result : decl.init;
      if (bodyExpr.kind !== 'WhenExpr' || p0Ty.kind !== 'Ind') {
        throw new DeduktDiagnosticError(
          'E6002',
          decl.span,
          `[TRAN-REC-004] recursive definition '${decl.name}' has no provable structural descent`,
        );
      }
      const recBranches: KStructRecBranch[] = [];
      for (const br of bodyExpr.branches) {
        if (br.isElse || br.patterns.length !== 1) {
          throw new DeduktDiagnosticError('E6002', br.span, `structural recursion branch must match a constructor`);
        }
        const boundNames: string[] = [];
        const kPat = lowerSurfacePattern(state, p0Ty.name, br.patterns[0], boundNames);
        if (kPat.kind !== 'PatCon') {
          throw new DeduktDiagnosticError('E6002', br.span, `structural recursion branch must match a constructor`);
        }
        let brScope: NameScope = [];
        let brCtx: KCtx = EMPTY_KCTX;
        for (const bn of boundNames) {
          brScope = [bn, ...brScope];
          brCtx = extendAssum(brCtx, p0Ty, bn);
        }
        recBranches.push({
          conName: kPat.conName,
          body: lowerRecBody(state, brCtx, brScope, decl.name, br.body),
          span: br.span,
        });
      }
      kValTerm = translateStructuralRec(
        state.env,
        state.univ,
        EMPTY_KCTX,
        {
          fnName: decl.name,
          blockName: p0Ty.name,
          returnType: retTy,
          motiveSort: K_TYPE0,
          branches: recBranches,
          span: decl.span,
        },
        state.options,
      );
    } else {
      // Non-recursive function: bind `fnTy.params` around `decl.init`
      let curCtx: KCtx = EMPTY_KCTX;
      let curScope: NameScope = [];
      const paramList: { name: string | null; type: KTerm; span: SourceSpan }[] = [];
      for (const p of fnTy.params) {
        const pTy = lowerTypeExpr(state, curScope, p.type);
        paramList.push({ name: p.name, type: pTy, span: p.span });
        curCtx = extendAssum(curCtx, pTy, p.name ?? undefined);
        curScope = [p.name, ...curScope];
      }
      const retTy = lowerTypeExpr(state, curScope, fnTy.returnType);
      let body = lowerExpr(state, curCtx, curScope, decl.init, retTy);
      for (let i = paramList.length - 1; i >= 0; i--) {
        body = kLam(paramList[i].type, body, paramList[i].name ?? undefined, paramList[i].span);
      }
      kValTerm = body;
    }
  } else {
    if (isSelfRecursive) {
      throw new DeduktDiagnosticError(
        'E6002',
        decl.span,
        `[TRAN-REC-004] recursive definition '${decl.name}' has no provable structural descent`,
      );
    }
    const annTy = decl.typeAnn ? lowerTypeExpr(state, [], decl.typeAnn) : undefined;
    kValTerm = lowerExpr(state, EMPTY_KCTX, [], decl.init, annTy);
    kTypeTerm = annTy ?? inferType(state.env, state.univ, EMPTY_KCTX, kValTerm, state.options);
  }

  const constDecl: KConstDecl = {
    name: decl.name,
    levelParams: [],
    constraints: [],
    type: kTypeTerm,
    value: kValTerm,
    transparent: !isOpaque,
    isPure: true,
    isTotal: true,
    span: decl.span,
  };
  state.env = declareConstant(state.env, constDecl, state.options);
  verifiedConstants.push(decl.name);
}
