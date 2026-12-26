import type { BlockExpr, CallArg, CallExpr, CircumfixExpr, Decl, Expr, IfExpr, JuxtaChain, ModuleNode, OperatorTokenNode, SourceSpan, Stmt, SubscriptExpr, SuperscriptExpr, SurfaceChainSegment, SurfaceOpChain } from '../ast/index.ts';
import { ScopedNotationPool, type NotationEntry, type OperatorNotationEntry, type PatternNotationEntry, type PrecedenceDag } from './index.ts';
import { instantiateTarget, matchSurfacePattern } from './index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { mergeSpans } from '../frontend/index.ts';
import type { ElaboratedCandidate } from './ElaboratedCandidate.ts';
import type { SurfaceTypeOracle } from './SurfaceTypeOracle.ts';
import { SurfaceElaborationMemo } from './SurfaceElaborationMemo.ts';
import type { SurfaceElaborateOptions } from './SurfaceElaborateOptions.ts';
import type { OperatorSegmentSplit } from './OperatorSegmentSplit.ts';
import type { PrecTreeNode } from './PrecTreeNode.ts';
import { segmentOperatorSequence, buildPrecedenceTree, cartesianProduct, deduplicateCandidates, exprMemoKey, formatSimpleTypeName } from './elaborate.ts';

export class SurfaceElaborator {
  private readonly pool: ScopedNotationPool;
  private readonly dag: PrecedenceDag;
  private readonly oracle?: SurfaceTypeOracle;
  private readonly memo: SurfaceElaborationMemo;
  private readonly maxDerivations: number;
  private derivations = 0;

  constructor(pool: ScopedNotationPool, options: SurfaceElaborateOptions) {
    this.pool = pool;
    this.dag = pool.buildPrecedenceDag();
    this.oracle = options.typeOracle;
    this.memo = options.memo ?? new SurfaceElaborationMemo();
    this.maxDerivations = options.maxDerivations ?? 1024;
  }

  private bumpDerivations(span: SourceSpan, count = 1): void {
    this.derivations += count;
    if (this.derivations > this.maxDerivations) {
      throw new DeduktDiagnosticError(
        'E5009',
        span,
        `elaboration exploration budget exhausted (${this.maxDerivations} derivations)`,
      );
    }
  }

  private envHash(): string {
    return this.oracle?.envHash ?? 'untyped';
  }

  private isSubtype(actual: string, expected: string): boolean {
    if (actual === expected) return true;
    return this.oracle?.isSubtype ? this.oracle.isSubtype(actual, expected) : false;
  }

  elaborateModule(mod: ModuleNode): ModuleNode {
    const decls = mod.decls.map((d) => this.elaborateDecl(d));
    const script: Stmt[] = [];
    let curElab: SurfaceElaborator = this;
    let curPool: ScopedNotationPool | null = null;
    for (const s of mod.script) {
      if (s.kind === 'DeclStmt' && s.decl.kind === 'NotationDecl') {
        if (!curPool) {
          curPool = new ScopedNotationPool('block', { name: '<script>' }, this.pool);
        }
        curPool.addNotationDecl(s.decl);
        curElab = new SurfaceElaborator(curPool, {
          typeOracle: this.oracle,
          maxDerivations: this.maxDerivations,
        });
        script.push(s);
      } else {
        script.push(curElab.elaborateStmt(s));
      }
    }
    return {
      ...mod,
      decls,
      script,
    };
  }

  private elaborateDecl(decl: Decl): Decl {
    switch (decl.kind) {
      case 'DefDecl': {
        const expected = decl.typeAnn ? formatSimpleTypeName(decl.typeAnn) : null;
        return { ...decl, init: this.elaborateRoot(decl.init, expected).expr };
      }
      case 'ContextDecl':
        return {
          ...decl,
          members: decl.members.map((m) =>
            m.kind === 'ContextDecl' ||
            m.kind === 'SealedDecl' ||
            m.kind === 'DefDecl' ||
            m.kind === 'AbstractDecl' ||
            m.kind === 'UsingDecl' ||
            m.kind === 'NotationDecl'
              ? this.elaborateDecl(m)
              : this.elaborateStmt(m),
          ),
        };
      default:
        return decl;
    }
  }

  private elaborateStmt(stmt: Stmt): Stmt {
    switch (stmt.kind) {
      case 'ValBind': {
        const expected = stmt.typeAnn ? formatSimpleTypeName(stmt.typeAnn) : null;
        return { ...stmt, init: this.elaborateRoot(stmt.init, expected).expr };
      }
      case 'MutBind': {
        const expected = stmt.typeAnn ? formatSimpleTypeName(stmt.typeAnn) : null;
        return { ...stmt, init: this.elaborateRoot(stmt.init, expected).expr };
      }
      case 'MultiBind':
        return { ...stmt, init: this.elaborateRoot(stmt.init, null).expr };
      case 'ExprStmt':
        return { ...stmt, expr: this.elaborateRoot(stmt.expr, null).expr };
      case 'ReturnExpr':
        return {
          ...stmt,
          value: stmt.value ? this.elaborateRoot(stmt.value, null).expr : null,
        };
      case 'ThrowExpr':
        return { ...stmt, value: this.elaborateRoot(stmt.value, null).expr };
      case 'AssignStmt':
        return { ...stmt, value: this.elaborateRoot(stmt.value, null).expr };
      case 'WhileStmt':
        return {
          ...stmt,
          cond: this.elaborateRoot(stmt.cond, null).expr,
          body: this.elaborateRoot(stmt.body, null).expr as BlockExpr,
        };
      case 'DeclStmt':
        return { ...stmt, decl: this.elaborateDecl(stmt.decl) };
    }
  }

  /** Step 5 Uniqueness and Determinism Gate (`[ELAB-AMB-001]`). */
  elaborateRoot(expr: Expr, expectedType: string | null): ElaboratedCandidate {
    const raw = this.elaborateCandidates(expr, expectedType);
    const filtered =
      expectedType !== null && this.oracle
        ? raw.filter((c) => c.type === null || this.isSubtype(c.type, expectedType))
        : raw;
    const unique = deduplicateCandidates(filtered);

    if (unique.length === 0) {
      throw new DeduktDiagnosticError(
        'E5007',
        expr.span,
        `no typed elaboration reading for ${expr.kind}${expectedType ? ` at expected type ${expectedType}` : ''}`,
      );
    }
    if (unique.length > 1) {
      throw new DeduktDiagnosticError(
        'E5008',
        expr.span,
        `ambiguous elaboration: ${unique.length} distinct readings remain`,
      );
    }
    return unique[0];
  }

  private elaborateCandidates(
    expr: Expr,
    expectedType: string | null,
  ): readonly ElaboratedCandidate[] {
    const subjKey = exprMemoKey(expr);
    const memoKey = this.memo.makeKey(subjKey, this.envHash(), expectedType);
    const cached = this.memo.get(memoKey);
    if (cached !== undefined) return cached;

    const result = this.computeCandidates(expr, expectedType);
    this.memo.set(memoKey, result);
    return result;
  }

  private computeCandidates(
    expr: Expr,
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    this.bumpDerivations(expr.span, 1);

    switch (expr.kind) {
      case 'IntLit':
      case 'FloatLit':
      case 'BoolLit':
      case 'CharLit':
      case 'StringLit':
      case 'UnitLit':
      case 'Ident':
      case 'MacroSymExpr':
      case 'InspectionExpr':
        return [{ expr, type: this.oracle ? this.oracle.inferLeafType(expr) : null }];

      case 'CircumfixExpr':
        return this.elaborateCircumfix(expr, expectedType);

      case 'SubscriptExpr':
        return this.elaborateScript(expr, 'Subscript', '_{}', expectedType);

      case 'SuperscriptExpr':
        return this.elaborateScript(expr, 'Superscript', '^{}', expectedType);

      case 'JuxtaChain':
        return this.elaborateJuxta(expr, expectedType);

      case 'SurfaceOpChain':
        return this.elaborateSurfaceOpChain(expr, expectedType);

      case 'CallExpr': {
        const callee = this.elaborateRoot(expr.callee, null);
        const args: CallArg[] = expr.args.map((a) => ({
          ...a,
          value: this.elaborateRoot(a.value, null).expr,
        }));
        const rebuilt: CallExpr = { ...expr, callee: callee.expr, args };
        return [{ expr: rebuilt, type: this.oracle ? this.oracle.inferLeafType(rebuilt) : null }];
      }

      case 'TupleExpr':
        return [
          {
            expr: {
              ...expr,
              elements: expr.elements.map((e) => this.elaborateRoot(e, null).expr),
            },
            type: null,
          },
        ];

      case 'MemberAccess':
        return [
          {
            expr: { ...expr, receiver: this.elaborateRoot(expr.receiver, null).expr },
            type: null,
          },
        ];

      case 'IndexExpr':
        return [
          {
            expr: {
              ...expr,
              receiver: this.elaborateRoot(expr.receiver, null).expr,
              indices: expr.indices.map((i) => this.elaborateRoot(i, null).expr),
            },
            type: null,
          },
        ];

      case 'QuoteExpr':
        return [
          {
            expr: { ...expr, inner: this.elaborateRoot(expr.inner, null).expr },
            type: null,
          },
        ];

      case 'SpliceExpr':
        return [
          {
            expr: { ...expr, metaExpr: this.elaborateRoot(expr.metaExpr, null).expr },
            type: null,
          },
        ];

      case 'BlockExpr': {
        const hasLocalNotations = expr.stmts.some(
          (s) => s.kind === 'DeclStmt' && s.decl.kind === 'NotationDecl',
        );
        if (!hasLocalNotations) {
          return [
            {
              expr: {
                ...expr,
                stmts: expr.stmts.map((s) => this.elaborateStmt(s)),
                result: this.elaborateRoot(expr.result, expectedType).expr,
              },
              type: null,
            },
          ];
        }
        const blockPool = new ScopedNotationPool('block', { name: '<block>' }, this.pool);
        let curElab: SurfaceElaborator = this;
        const outStmts: Stmt[] = [];
        for (const s of expr.stmts) {
          if (s.kind === 'DeclStmt' && s.decl.kind === 'NotationDecl') {
            blockPool.addNotationDecl(s.decl);
            curElab = new SurfaceElaborator(blockPool, {
              typeOracle: this.oracle,
              maxDerivations: this.maxDerivations,
            });
            outStmts.push(s);
          } else {
            outStmts.push(curElab.elaborateStmt(s));
          }
        }
        return [
          {
            expr: {
              ...expr,
              stmts: outStmts,
              result: curElab.elaborateRoot(expr.result, expectedType).expr,
            },
            type: null,
          },
        ];
      }

      case 'IfExpr':
        return [
          {
            expr: {
              ...expr,
              cond: this.elaborateRoot(expr.cond, 'Bool').expr,
              thenBranch: this.elaborateRoot(expr.thenBranch, expectedType).expr as BlockExpr,
              elseBranch:
                expr.elseBranch.kind === 'UnitLit'
                  ? expr.elseBranch
                  : (this.elaborateRoot(expr.elseBranch, expectedType).expr as
                      | BlockExpr
                      | IfExpr),
            },
            type: null,
          },
        ];

      default:
        return [{ expr, type: null }];
    }
  }

  // --------------------------------------------------------------------------
  // Pattern-Notation & Record-Notation Matching for Circumfix / Scripts
  // --------------------------------------------------------------------------

  private tryPatternNotations(
    expr: Expr,
    expectedType: string | null,
    filterFixity?: NotationEntry['fixity'],
  ): ElaboratedCandidate[] {
    const out: ElaboratedCandidate[] = [];
    const entries = this.pool
      .getActiveEntries()
      .filter(
        (e): e is PatternNotationEntry =>
          e.kind === 'PatternNotation' &&
          (filterFixity === undefined || e.fixity === filterFixity),
      );

    for (const entry of entries) {
      const match = matchSurfacePattern(entry.decl, expr, {
        checkTypeConstraint: this.oracle?.checkTypeConstraint,
      });
      if (!match) continue;

      // Elaborate bound subexpressions before instantiating target ([PATL-TRAN-003])
      const elabBindings = new Map<string, Expr>();
      const boundTypes: (string | null)[] = [];
      let failedSub = false;
      for (const mv of entry.decl.metavars) {
        const rawSub = match.bindings.get(mv.name)!;
        const subCands = this.elaborateCandidates(rawSub, null);
        if (subCands.length === 0) {
          failedSub = true;
          break;
        }
        elabBindings.set(mv.name, subCands[0].expr);
        boundTypes.push(subCands[0].type);
      }
      if (failedSub) continue;

      // Optional type check against pattern entry's declared parameter/result types
      if (this.oracle && entry.parameterTypes.length === boundTypes.length) {
        let typesOk = true;
        for (let i = 0; i < boundTypes.length; i++) {
          const bt = boundTypes[i];
          const pt = entry.parameterTypes[i].name;
          if (
            bt !== null &&
            pt !== 'Term' &&
            pt !== 'Index' &&
            pt !== 'Name' &&
            pt !== 'Literal' &&
            pt !== 'Any' &&
            !this.isSubtype(bt, pt)
          ) {
            typesOk = false;
            break;
          }
        }
        if (!typesOk) continue;
      }

      const inst = instantiateTarget(
        entry.decl,
        elabBindings,
        match.surfaceOrder,
        expr.span,
      );
      const resType = entry.resultType.name !== 'Any' ? entry.resultType.name : null;
      if (expectedType !== null && resType !== null && this.oracle && !this.isSubtype(resType, expectedType)) {
        continue;
      }
      out.push({ expr: inst, type: resType });
    }
    return out;
  }

  private elaborateCircumfix(
    expr: CircumfixExpr,
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    const out = this.tryPatternNotations(expr, expectedType, 'Circumfix');

    // Also check OperatorNotation entries with fixity === 'Circumfix'
    const symKey =
      expr.delimiter === 'Bar'
        ? '|_|'
        : expr.delimiter === 'Norm'
          ? '‖_‖'
          : '⟨_⟩';
    const opEntries = this.pool
      .getActiveEntries(symKey)
      .filter((e): e is OperatorNotationEntry => e.kind === 'OperatorNotation' && e.fixity === 'Circumfix');

    if (opEntries.length > 0) {
      const argCandsList = expr.args.map((a) => this.elaborateCandidates(a, null));
      for (const entry of opEntries) {
        if (entry.parameterTypes.length !== expr.args.length) continue;
        for (const argCombo of cartesianProduct(argCandsList, this.maxDerivations, expr.span)) {
          const callCand = this.tryApplyOpNotation(entry, argCombo, expr.span, expectedType);
          if (callCand) out.push(callCand);
        }
      }
    }

    return out;
  }

  private elaborateScript(
    expr: SubscriptExpr | SuperscriptExpr,
    fixity: 'Subscript' | 'Superscript',
    symKey: '_{}' | '^{}',
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    const out = this.tryPatternNotations(expr, expectedType, fixity);

    const opEntries = this.pool
      .getActiveEntries(symKey)
      .filter((e): e is OperatorNotationEntry => e.kind === 'OperatorNotation' && e.fixity === fixity);

    if (opEntries.length > 0) {
      const allArgs = [expr.base, ...expr.args.map((a) => a.value)];
      const argCandsList = allArgs.map((a) => this.elaborateCandidates(a, null));
      for (const entry of opEntries) {
        if (entry.parameterTypes.length !== allArgs.length) continue;
        for (const argCombo of cartesianProduct(argCandsList, this.maxDerivations, expr.span)) {
          const callCand = this.tryApplyOpNotation(entry, argCombo, expr.span, expectedType);
          if (callCand) out.push(callCand);
        }
      }
    }

    return out;
  }

  // --------------------------------------------------------------------------
  // Step 1 — Juxtaposition Expansion ([ELAB-JUX-001], E5004/E5007/E5008)
  // --------------------------------------------------------------------------

  private elaborateJuxta(
    jc: JuxtaChain,
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    const candidates: ElaboratedCandidate[] = [];
    let hasStructuralReading = false;

    // Reading A: active PatternNotation with fixity === 'Juxtapose'
    const patMatches = this.tryPatternNotations(jc, expectedType, 'Juxtapose');
    if (patMatches.length > 0) {
      hasStructuralReading = true;
      candidates.push(...patMatches);
    }

    // Reading B: factor(s) naming active Prefix/Infix/Postfix operators (e.g. `vec1 cross vec2`)
    const factors = jc.factors;
    // B1: Infix named operator `eL op eR` (3+ odd factors with infix ops at odd indices)
    if (factors.length >= 3 && factors.length % 2 === 1) {
      const opFactors: OperatorNotationEntry[][] = [];
      const operands: Expr[] = [];
      let allOddAreInfix = true;
      for (let i = 0; i < factors.length; i++) {
        if (i % 2 === 0) {
          operands.push(factors[i]);
        } else {
          const f = factors[i];
          if (f.kind !== 'Ident') {
            allOddAreInfix = false;
            break;
          }
          const infixes = this.pool
            .getActiveEntries(f.name)
            .filter(
              (e): e is OperatorNotationEntry =>
                e.kind === 'OperatorNotation' &&
                (e.fixity === 'InfixLeft' ||
                  e.fixity === 'InfixRight' ||
                  e.fixity === 'InfixNonAssoc'),
            );
          if (infixes.length === 0) {
            allOddAreInfix = false;
            break;
          }
          opFactors.push(infixes);
        }
      }
      if (allOddAreInfix) {
        hasStructuralReading = true;
        const operandCands = operands.map((o) => this.elaborateCandidates(o, null));
        candidates.push(
          ...this.elaborateInfixChain(operandCands, opFactors, jc.span, expectedType),
        );
      }
    }

    // B2: Prefix named operator `op e` (2 factors)
    if (factors.length === 2 && factors[0].kind === 'Ident') {
      const prefixes = this.pool
        .getActiveEntries(factors[0].name)
        .filter((e): e is OperatorNotationEntry => e.kind === 'OperatorNotation' && e.fixity === 'Prefix');
      if (prefixes.length > 0) {
        hasStructuralReading = true;
        const argCands = this.elaborateCandidates(factors[1], null);
        for (const op of prefixes) {
          for (const arg of argCands) {
            const c = this.tryApplyOpNotation(op, [arg], jc.span, expectedType);
            if (c) candidates.push(c);
          }
        }
      }
    }

    // B3: Postfix named operator `e op` (2 factors)
    if (factors.length === 2 && factors[1].kind === 'Ident') {
      const postfixes = this.pool
        .getActiveEntries(factors[1].name)
        .filter((e): e is OperatorNotationEntry => e.kind === 'OperatorNotation' && e.fixity === 'Postfix');
      if (postfixes.length > 0) {
        hasStructuralReading = true;
        const argCands = this.elaborateCandidates(factors[0], null);
        for (const op of postfixes) {
          for (const arg of argCands) {
            const c = this.tryApplyOpNotation(op, [arg], jc.span, expectedType);
            if (c) candidates.push(c);
          }
        }
      }
    }

    // Reading C: virtual binary JUXTA operator from active Juxtapose OperatorNotations
    const juxtaOps = this.pool
      .getActiveEntries()
      .filter((e): e is OperatorNotationEntry => e.kind === 'OperatorNotation' && e.fixity === 'Juxtapose');
    if (juxtaOps.length > 0) {
      hasStructuralReading = true;
      const operandCands = factors.map((f) => this.elaborateCandidates(f, null));
      const juxtaAsInfix: OperatorNotationEntry[] = juxtaOps.map((op) => ({
        ...op,
        fixity: 'InfixLeft',
      }));
      const opSlots = Array.from({ length: factors.length - 1 }, () => juxtaAsInfix);
      candidates.push(
        ...this.elaborateInfixChain(operandCands, opSlots, jc.span, expectedType),
      );
    }

    if (!hasStructuralReading) {
      throw new DeduktDiagnosticError(
        'E5004',
        jc.span,
        `no juxtaposition reading for '${factors.length}-factor' chain`,
      );
    }

    return candidates;
  }

  // --------------------------------------------------------------------------
  // Steps 2–4 — SurfaceOpChain: Pattern Match, Multi-Token Segmentation & DAG
  // --------------------------------------------------------------------------

  private elaborateSurfaceOpChain(
    chain: SurfaceOpChain,
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    if (chain.segments.length !== 1) {
      throw new DeduktDiagnosticError(
        'E5005',
        chain.span,
        'multi-segment backtick chains must be desugared before surface elaboration',
      );
    }

    // 1. Try matching active PatternNotations directly against the SurfaceOpChain
    const patCands = this.tryPatternNotations(chain, expectedType);

    const seg = chain.segments[0];
    // If any separator is non-OpSep (IsSep/InSep), return pattern matches only
    if (seg.separators.some((s) => s.kind !== 'OpSep')) {
      return patCands;
    }

    // 2. Try OperatorNotation segmentation + precedence DAG
    let opCands: ElaboratedCandidate[] = [];
    let segError: DeduktDiagnosticError | null = null;
    try {
      opCands = this.elaborateOperatorSegment(seg, expectedType);
    } catch (err) {
      if (err instanceof DeduktDiagnosticError && err.diagnostic.code === 'E5005') {
        segError = err;
      } else {
        throw err;
      }
    }

    if (patCands.length > 0) {
      return [...patCands, ...opCands];
    }
    if (segError !== null) {
      throw segError;
    }
    return opCands;
  }

  private elaborateOperatorSegment(
    seg: SurfaceChainSegment,
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    // Validate leading prefix ops & trailing postfix ops
    for (const op of seg.leadingOps) {
      if (op.text === '=') {
        throw new DeduktDiagnosticError('E0001', op.span, "reserved '=' in expression");
      }
      const prefixes = this.getOpEntries(op.text, 'Prefix');
      if (prefixes.length === 0) {
        throw new DeduktDiagnosticError('E5005', op.span, `no prefix operator '${op.text}'`);
      }
    }
    for (const op of seg.trailingOps) {
      if (op.text === '=') {
        throw new DeduktDiagnosticError('E0001', op.span, "reserved '=' in expression");
      }
      const postfixes = this.getOpEntries(op.text, 'Postfix');
      if (postfixes.length === 0) {
        throw new DeduktDiagnosticError('E5005', op.span, `no postfix operator '${op.text}'`);
      }
    }

    // Step 2: Segment every separator between adjacent operands
    const sepSplits: OperatorSegmentSplit[][] = [];
    for (const sep of seg.separators) {
      if (sep.kind !== 'OpSep') {
        throw new DeduktDiagnosticError('E5005', sep.span, 'unsupported chain separator');
      }
      for (const t of sep.operators) {
        if (t.text === '=') {
          throw new DeduktDiagnosticError('E0001', t.span, "reserved '=' in expression");
        }
      }
      sepSplits.push(segmentOperatorSequence(sep.operators, this.pool, sep.span));
    }

    const baseOperandCands = seg.operands.map((op) => this.elaborateCandidates(op, null));
    const allResults: ElaboratedCandidate[] = [];

    // Enumerate combinations of splits across all separators
    const splitCombos =
      sepSplits.length === 0
        ? [[]]
        : cartesianProduct(sepSplits, this.maxDerivations, seg.span);

    for (const combo of splitCombos) {
      this.bumpDerivations(seg.span, 1);

      // Attach leading/split prefix ops and trailing/split postfix ops to each operand
      const wrappedOperands: ElaboratedCandidate[][] = [];
      const infixSlots: OperatorNotationEntry[][] = [];

      for (let i = 0; i < seg.operands.length; i++) {
        const prefixes: OperatorTokenNode[] =
          i === 0 ? [...seg.leadingOps] : [...combo[i - 1].prefixOps];
        const postfixes: OperatorTokenNode[] =
          i === seg.operands.length - 1 ? [...seg.trailingOps] : [...combo[i].postfixOps];

        let curCands: ElaboratedCandidate[] = [...baseOperandCands[i]];
        // Apply postfix ops left-to-right (tightest on operand)
        for (const pTok of postfixes) {
          const ops = this.getOpEntries(pTok.text, 'Postfix');
          const next: ElaboratedCandidate[] = [];
          for (const op of ops) {
            for (const c of curCands) {
              const applied = this.tryApplyOpNotation(op, [c], mergeSpans(c.expr.span, pTok.span), null);
              if (applied) next.push(applied);
            }
          }
          curCands = next;
        }
        // Apply prefix ops right-to-left (innermost first)
        for (let p = prefixes.length - 1; p >= 0; p--) {
          const pTok = prefixes[p];
          const ops = this.getOpEntries(pTok.text, 'Prefix');
          const next: ElaboratedCandidate[] = [];
          for (const op of ops) {
            for (const c of curCands) {
              const applied = this.tryApplyOpNotation(op, [c], mergeSpans(pTok.span, c.expr.span), null);
              if (applied) next.push(applied);
            }
          }
          curCands = next;
        }
        wrappedOperands.push(curCands);
      }

      for (const sp of combo) {
        if (sp.infixOp === null) {
          const juxtaOps = this.pool
            .getActiveEntries()
            .filter((e): e is OperatorNotationEntry => e.kind === 'OperatorNotation' && e.fixity === 'Juxtapose')
            .map((op): OperatorNotationEntry => ({ ...op, fixity: 'InfixLeft' }));
          infixSlots.push(juxtaOps);
        } else {
          infixSlots.push(this.getInfixOpEntries(sp.infixOp.text));
        }
      }

      if (wrappedOperands.length === 1) {
        allResults.push(...wrappedOperands[0]);
      } else {
        allResults.push(
          ...this.elaborateInfixChain(wrappedOperands, infixSlots, seg.span, expectedType),
        );
      }
    }

    return allResults;
  }

  // --------------------------------------------------------------------------
  // Step 3 & Step 4 — Precedence DAG Tree Construction & Type Pruning
  // --------------------------------------------------------------------------

  private elaborateInfixChain(
    operandCands: readonly (readonly ElaboratedCandidate[])[],
    infixSlots: readonly (readonly OperatorNotationEntry[])[],
    span: SourceSpan,
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    const opCombos = cartesianProduct(infixSlots, this.maxDerivations, span);
    const out: ElaboratedCandidate[] = [];

    for (const opCombo of opCombos) {
      this.bumpDerivations(span, 1);
      // Build unique precedence tree for this operator assignment via shunting-yard
      const tree = buildPrecedenceTree(opCombo, this.dag, span);
      // Step 4: Bottom-up type-directed pruning on the tree
      const treeCands = this.evalPrecedenceTree(tree, operandCands, span, expectedType);
      out.push(...treeCands);
    }

    return out;
  }

  private evalPrecedenceTree(
    node: PrecTreeNode,
    operandCands: readonly (readonly ElaboratedCandidate[])[],
    span: SourceSpan,
    expectedType: string | null,
  ): ElaboratedCandidate[] {
    if (node.kind === 'Leaf') {
      return [...operandCands[node.operandIndex]];
    }
    const leftCands = this.evalPrecedenceTree(node.left, operandCands, span, null);
    if (leftCands.length === 0) return [];
    const rightCands = this.evalPrecedenceTree(node.right, operandCands, span, null);
    if (rightCands.length === 0) return [];

    const out: ElaboratedCandidate[] = [];
    for (const l of leftCands) {
      for (const r of rightCands) {
        this.bumpDerivations(span, 1);
        const applied = this.tryApplyOpNotation(
          node.op,
          [l, r],
          mergeSpans(l.expr.span, r.expr.span),
          expectedType,
        );
        if (applied) out.push(applied);
      }
    }
    return out;
  }

  private tryApplyOpNotation(
    op: OperatorNotationEntry,
    args: readonly ElaboratedCandidate[],
    span: SourceSpan,
    expectedType: string | null,
  ): ElaboratedCandidate | null {
    if (this.oracle) {
      if (op.parameterTypes.length !== args.length) return null;
      for (let i = 0; i < args.length; i++) {
        const argTy = args[i].type;
        const paramTy = op.parameterTypes[i].name;
        if (
          argTy !== null &&
          paramTy !== 'Core.Operand' &&
          paramTy !== 'Any' &&
          !this.isSubtype(argTy, paramTy)
        ) {
          return null;
        }
      }
    }

    const resType =
      op.resultType.name === 'Core.Result'
        ? (args[0]?.type ?? null)
        : op.resultType.name;

    if (
      expectedType !== null &&
      resType !== null &&
      this.oracle &&
      !this.isSubtype(resType, expectedType)
    ) {
      return null;
    }

    const call: CallExpr = {
      kind: 'CallExpr',
      callee: { kind: 'Ident', name: op.target.name, span },
      typeArgs: [],
      args: args.map((a) => ({
        kind: 'PositionalArg',
        value: a.expr,
        span: a.expr.span,
      })),
      span,
    };
    return { expr: call, type: resType };
  }

  private getOpEntries(
    symbol: string,
    fixity: OperatorNotationEntry['fixity'],
  ): OperatorNotationEntry[] {
    return this.pool
      .getActiveEntries(symbol)
      .filter(
        (e): e is OperatorNotationEntry =>
          e.kind === 'OperatorNotation' && e.fixity === fixity,
      );
  }

  private getInfixOpEntries(symbol: string): OperatorNotationEntry[] {
    return this.pool
      .getActiveEntries(symbol)
      .filter(
        (e): e is OperatorNotationEntry =>
          e.kind === 'OperatorNotation' &&
          (e.fixity === 'InfixLeft' ||
            e.fixity === 'InfixRight' ||
            e.fixity === 'InfixNonAssoc'),
      );
  }
}
