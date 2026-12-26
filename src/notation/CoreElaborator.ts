import { ChainSegmentContext, DeduktFileContext, OperatorChainContext, OperatorTokenContext } from '../generated/DeduKtParser.ts';
import type { BlockExpr, CallExpr, Expr, ModuleNode, OperatorTokenNode, SourceSpan, Stmt, SurfaceChainSeparator, SurfaceOpChain, ValBind } from '../ast/index.ts';
import { DeduktDiagnosticError, UnsupportedNodeError } from '../diagnostics/index.ts';
import { lowerCore, mergeSpans, type LowerHelpers } from '../frontend/index.ts';
import type { OperatorSpec } from './OperatorSpec.ts';
import { OperatorTable } from './OperatorTable.ts';
import { ElaborationCache } from './ElaborationCache.ts';
import type { ElaborateOptions } from './ElaborateOptions.ts';
import type { PendingInfixOp } from './PendingInfixOp.ts';
import { CORE_OPERATOR_TABLE, buildInfixExpr, splitSegmentChildren, containsExplicitPlaceholder } from './elaborate.ts';

export class CoreElaborator {
  private readonly file?: string;
  private readonly operators: OperatorTable;
  private readonly cache: ElaborationCache;
  private readonly expectedTypeHash: string;
  private readonly allowSurface: boolean;
  private activeBacktickBinder: string | null = null;
  private tempCounter = 0;

  constructor(options: ElaborateOptions) {
    this.file = options.file;
    this.operators = options.operators ?? CORE_OPERATOR_TABLE;
    this.cache = options.cache ?? new ElaborationCache();
    this.expectedTypeHash = options.expectedTypeHash ?? '*';
    this.allowSurface = options.allowSurface ?? false;
  }

  private currentEnvHash(): string {
    return `${this.operators.hash}|_=${this.activeBacktickBinder ?? 'none'}`;
  }

  private freshTempBinder(): string {
    return `__pipe_${this.tempCounter++}`;
  }

  elaborateFile(tree: DeduktFileContext): ModuleNode {
    return lowerCore(tree, {
      file: this.file,
      allowSurface: this.allowSurface,
      allowTry: true,
      hooks: {
        elaborateOperatorChain: (ctx, helpers) =>
          this.elaborateOperatorChain(ctx, helpers),
        lowerPipePlaceholder: (_ctx, span) => {
          if (this.activeBacktickBinder === null) {
            throw new DeduktDiagnosticError(
              'E2005',
              span,
              "'_' is not allowed in expression position outside a backtick continuation",
            );
          }
          return {
            kind: 'Ident',
            name: this.activeBacktickBinder,
            span,
          };
        },
      },
    });
  }

  private elaborateOperatorChain(
    ctx: OperatorChainContext,
    helpers: LowerHelpers,
  ): Expr {
    const envHash = this.currentEnvHash();
    const cached = this.cache.get(ctx, envHash, this.expectedTypeHash);
    if (cached !== undefined) {
      return cached;
    }

    const segs = ctx.chainSegment();
    let result: Expr;
    if (segs.length === 1) {
      if (this.allowSurface && this.segmentNeedsSurfaceElaboration(segs[0])) {
        result = this.buildSurfaceOpChain(ctx, segs[0], helpers);
      } else {
        result = this.elaborateSegment(segs[0], helpers, false);
      }
    } else {
      result = this.elaborateBacktickChain(ctx, segs, helpers);
    }

    this.cache.set(ctx, envHash, this.expectedTypeHash, result);
    return result;
  }

  /**
   * [PATL-TICK-001..004] & O13.6:
   * Left-to-right flattening of `e_0 ` e_1 ` ... ` e_n` into sequential
   * immutable bindings updating `_` at each step. Backticks and `_` are
   * completely erased in the returned BlockExpr.
   */
  private elaborateBacktickChain(
    ctx: OperatorChainContext,
    segs: ChainSegmentContext[],
    helpers: LowerHelpers,
  ): BlockExpr {
    const outerBinder = this.activeBacktickBinder;
    const stmts: Stmt[] = [];

    const elaborateStep = (
      idx: number,
      prependImplicitLhs: boolean,
      allowLeadingPlus: boolean,
    ): { expr: Expr; nextIdx: number } => {
      const seg = segs[idx];
      const parsed = splitSegmentChildren(seg);
      if (idx < segs.length - 1 && parsed.trailingOps.length > 0) {
        // Segment ends with a trailing infix operator before a backtick
        // (e.g. `2 + ` + 2 + 3`, `2 + ` 2 + 3`, `a + b * ` c + d`).
        // Recursively elaborate the right-hand branch and bind it to a temp,
        // then complete this segment with that temp as the trailing RHS operand.
        const rhsStep = elaborateStep(idx + 1, false, true);
        const rhsTemp = this.freshTempBinder();
        stmts.push({
          kind: 'ValBind',
          name: rhsTemp,
          isLocal: false,
          typeAnn: null,
          init: rhsStep.expr,
          span: rhsStep.expr.span,
        });
        const rhsIdent: Expr = {
          kind: 'Ident',
          name: rhsTemp,
          span: rhsStep.expr.span,
        };
        const combined = this.elaborateSegment(
          seg,
          helpers,
          prependImplicitLhs,
          allowLeadingPlus,
          rhsIdent,
        );
        return { expr: combined, nextIdx: rhsStep.nextIdx };
      }
      const expr = this.elaborateSegment(seg, helpers, prependImplicitLhs, allowLeadingPlus);
      return { expr, nextIdx: idx + 1 };
    };

    // Branch 0 elaborates under the enclosing `_` binding (if any).
    let step = elaborateStep(0, false, false);
    let prevExpr = step.expr;
    let i = step.nextIdx;

    if (i < segs.length) {
      let currentTemp = this.freshTempBinder();
      stmts.push({
        kind: 'ValBind',
        name: currentTemp,
        isLocal: false,
        typeAnn: null,
        init: prevExpr,
        span: prevExpr.span,
      });

      try {
        while (i < segs.length) {
          this.activeBacktickBinder = currentTemp;
          const seg = segs[i];
          const parsed = splitSegmentChildren(seg);
          const hasExplicitUnderscore = containsExplicitPlaceholder(seg);
          const startsWithInfix =
            parsed.leadingOps.length > 0 &&
            this.operators.getInfix(parsed.leadingOps[0].getText()) !== undefined;

          // [PATL-TICK-003]: If a continuation branch contains no explicit `_`
          // and begins with a binary operator, prepend `_` as its left operand.
          const prependImplicitLhs = !hasExplicitUnderscore && startsWithInfix;
          step = elaborateStep(i, prependImplicitLhs, false);
          i = step.nextIdx;

          if (i < segs.length) {
            currentTemp = this.freshTempBinder();
            stmts.push({
              kind: 'ValBind',
              name: currentTemp,
              isLocal: false,
              typeAnn: null,
              init: step.expr,
              span: step.expr.span,
            });
          } else {
            prevExpr = step.expr;
          }
        }
      } finally {
        this.activeBacktickBinder = outerBinder;
      }
    }

    return {
      kind: 'BlockExpr',
      stmts,
      result: prevExpr,
      span: helpers.spanOf(ctx),
    };
  }

  private segmentNeedsSurfaceElaboration(seg: ChainSegmentContext): boolean {
    const parsed = splitSegmentChildren(seg);
    // Reject reserved '=' immediately even in surface mode
    for (const op of [...parsed.leadingOps, ...parsed.trailingOps]) {
      if (op.getText() === '=') return false;
    }
    if (parsed.trailingOps.length > 0) return true;
    for (const op of parsed.leadingOps) {
      if (op.attachment().length > 0 || !this.operators.getPrefix(op.getText())) {
        return true;
      }
    }
    for (const sep of parsed.separators) {
      if (sep.IS() || sep.IN()) continue;
      const ops = sep.operatorToken();
      for (const tok of ops) {
        if (tok.getText() === '=') return false;
        if (tok.attachment().length > 0) return true;
      }
      if (ops.length > 0 && !this.operators.getInfix(ops[0].getText())) {
        return true;
      }
      for (let i = 1; i < ops.length; i++) {
        if (!this.operators.getPrefix(ops[i].getText())) return true;
      }
    }
    return false;
  }

  private buildSurfaceOpChain(
    ctx: OperatorChainContext,
    seg: ChainSegmentContext,
    helpers: LowerHelpers,
  ): SurfaceOpChain {
    const parsed = splitSegmentChildren(seg);
    const toOpNode = (tok: OperatorTokenContext): OperatorTokenNode => ({
      kind: 'OperatorToken',
      text: tok.getText(),
      isMacroSym: tok.getText().startsWith('\\'),
      attachments: [],
      span: helpers.spanOf(tok),
    });
    const separators: SurfaceChainSeparator[] = parsed.separators.map((sep) => ({
      kind: 'OpSep',
      operators: sep.operatorToken().map(toOpNode),
      span: helpers.spanOf(sep),
    }));
    return {
      kind: 'SurfaceOpChain',
      segments: [
        {
          kind: 'SurfaceChainSegment',
          leadingOps: parsed.leadingOps.map(toOpNode),
          operands: parsed.operands.map((o) => helpers.lowerJuxtaChain(o)),
          separators,
          trailingOps: parsed.trailingOps.map(toOpNode),
          span: helpers.spanOf(seg),
        },
      ],
      span: helpers.spanOf(ctx),
    };
  }

  private elaborateSegment(
    seg: ChainSegmentContext,
    helpers: LowerHelpers,
    prependImplicitLhs: boolean,
    allowLeadingPlus = false,
    trailingRhsExpr?: Expr,
  ): Expr {
    const parsed = splitSegmentChildren(seg);

    // Core has no postfix operators unless a backtick RHS supplies the right operand.
    if (parsed.trailingOps.length > 0 && trailingRhsExpr === undefined) {
      const tok = parsed.trailingOps[0];
      const text = tok.getText();
      const span = helpers.spanOf(tok);
      if (text === '=') {
        throw this.reservedEqualsError(span);
      }
      throw new DeduktDiagnosticError(
        'E5005',
        span,
        `unexpected trailing operator '${text}' in Core expression`,
      );
    }

    const operands: Expr[] = [];
    const infixOps: PendingInfixOp[] = [];

    // 1. Leading operators + first juxtaChain
    let leadingStartIdx = 0;
    if (prependImplicitLhs) {
      if (this.activeBacktickBinder === null) {
        throw new DeduktDiagnosticError(
          'E2005',
          helpers.spanOf(seg),
          'implicit placeholder outside backtick continuation',
        );
      }
      const opTok = parsed.leadingOps[0];
      const opSpan = helpers.spanOf(opTok);
      const spec = this.resolveInfixOperator(opTok, opSpan);
      operands.push({
        kind: 'Ident',
        name: this.activeBacktickBinder,
        span: opSpan,
      });
      infixOps.push({ spec, span: opSpan });
      leadingStartIdx = 1;
    } else if (
      allowLeadingPlus &&
      parsed.leadingOps.length > 0 &&
      parsed.leadingOps[0].getText() === '+'
    ) {
      // Unary '+' identity in backtick RHS continuation (e.g. `2 + ` + 2 + 3`)
      leadingStartIdx = 1;
    }

    const firstOperand = this.applyPrefixOperators(
      parsed.leadingOps.slice(leadingStartIdx),
      helpers.lowerJuxtaChain(parsed.operands[0]),
      helpers,
    );
    operands.push(firstOperand);

    // 2. Alternating (chainSeparator, juxtaChain)
    for (let i = 0; i < parsed.separators.length; i++) {
      const sep = parsed.separators[i];
      if (sep.IS()) {
        throw new UnsupportedNodeError('TypeTestExpr', helpers.spanOf(sep));
      }
      if (sep.IN()) {
        throw new UnsupportedNodeError('InOperatorExpr', helpers.spanOf(sep));
      }
      const sepOps = sep.operatorToken();
      if (sepOps.length === 0) {
        throw new DeduktDiagnosticError(
          'E5005',
          helpers.spanOf(sep),
          'empty operator separator',
        );
      }

      const infixTok = sepOps[0];
      const infixSpan = helpers.spanOf(infixTok);
      const infixSpec = this.resolveInfixOperator(infixTok, infixSpan);
      infixOps.push({ spec: infixSpec, span: infixSpan });

      const rhsBase = helpers.lowerJuxtaChain(parsed.operands[i + 1]);
      const rhs = this.applyPrefixOperators(sepOps.slice(1), rhsBase, helpers);
      operands.push(rhs);
    }

    if (trailingRhsExpr !== undefined && parsed.trailingOps.length > 0) {
      const opTok = parsed.trailingOps[0];
      const opSpan = helpers.spanOf(opTok);
      const spec = this.resolveInfixOperator(opTok, opSpan);
      const rhsWithPrefixes = this.applyPrefixOperators(
        parsed.trailingOps.slice(1),
        trailingRhsExpr,
        helpers,
      );
      infixOps.push({ spec, span: opSpan });
      operands.push(rhsWithPrefixes);
    }

    return this.reduceInfixChain(operands, infixOps);
  }

  private resolveInfixOperator(
    tok: OperatorTokenContext,
    span: SourceSpan,
  ): OperatorSpec {
    if (tok.attachment().length > 0) {
      throw new UnsupportedNodeError('OperatorAttachment', span, tok.getText());
    }
    const text = tok.getText();
    if (text === '=') {
      throw this.reservedEqualsError(span);
    }
    const spec = this.operators.getInfix(text);
    if (!spec) {
      throw new DeduktDiagnosticError(
        'E5005',
        span,
        `unknown or non-infix Core operator '${text}'`,
      );
    }
    return spec;
  }

  private resolvePrefixOperator(
    tok: OperatorTokenContext,
    span: SourceSpan,
  ): OperatorSpec {
    if (tok.attachment().length > 0) {
      throw new UnsupportedNodeError('OperatorAttachment', span, tok.getText());
    }
    const text = tok.getText();
    if (text === '=') {
      throw this.reservedEqualsError(span);
    }
    const spec = this.operators.getPrefix(text);
    if (!spec) {
      throw new DeduktDiagnosticError(
        'E5005',
        span,
        `unknown or non-prefix Core operator '${text}'`,
      );
    }
    return spec;
  }

  private reservedEqualsError(span: SourceSpan): DeduktDiagnosticError {
    return new DeduktDiagnosticError(
      'E0001',
      span,
      "'=' is reserved for propositional equality; use '==' for computational equality or ':=' for binding",
    );
  }

  private applyPrefixOperators(
    ops: OperatorTokenContext[],
    operand: Expr,
    helpers: LowerHelpers,
  ): Expr {
    let current = operand;
    for (let i = ops.length - 1; i >= 0; i--) {
      const opTok = ops[i];
      const opSpan = helpers.spanOf(opTok);
      const spec = this.resolvePrefixOperator(opTok, opSpan);
      const call: CallExpr = {
        kind: 'CallExpr',
        callee: { kind: 'Ident', name: spec.canonicalName, span: opSpan },
        typeArgs: [],
        args: [{ kind: 'PositionalArg', value: current, span: current.span }],
        span: mergeSpans(opSpan, current.span),
      };
      current = call;
    }
    return current;
  }

  /**
   * Shunting-yard precedence/associativity reduction enforcing:
   * - E5006: chaining InfixNonAssoc operators at the same precedence.
   * - E5002: mixing InfixLeft and InfixRight at the exact same precedence.
   */
  private reduceInfixChain(
    operands: Expr[],
    infixOps: PendingInfixOp[],
  ): Expr {
    const valStack: Expr[] = [operands[0]];
    const opStack: PendingInfixOp[] = [];

    const popAndBuild = (): void => {
      const op = opStack.pop()!;
      const rhs = valStack.pop()!;
      const lhs = valStack.pop()!;
      valStack.push(buildInfixExpr(op, lhs, rhs));
    };

    for (let i = 0; i < infixOps.length; i++) {
      const next = infixOps[i];
      while (opStack.length > 0) {
        const top = opStack[opStack.length - 1];
        if (top.spec.precedence > next.spec.precedence) {
          popAndBuild();
          continue;
        }
        if (top.spec.precedence === next.spec.precedence) {
          if (
            top.spec.fixity === 'InfixNonAssoc' ||
            next.spec.fixity === 'InfixNonAssoc'
          ) {
            throw new DeduktDiagnosticError(
              'E5006',
              next.span,
              `non-associative operators '${top.spec.symbol}' and '${next.spec.symbol}' cannot be chained without parentheses`,
            );
          }
          if (top.spec.fixity !== next.spec.fixity) {
            throw new DeduktDiagnosticError(
              'E5002',
              next.span,
              `cannot mix ${top.spec.fixity} '${top.spec.symbol}' and ${next.spec.fixity} '${next.spec.symbol}' at the same precedence without parentheses`,
            );
          }
          if (top.spec.fixity === 'InfixLeft') {
            popAndBuild();
            continue;
          }
          // Both InfixRight: shift without reducing.
        }
        break;
      }
      opStack.push(next);
      valStack.push(operands[i + 1]);
    }

    while (opStack.length > 0) {
      popAndBuild();
    }
    return valStack[0];
  }
}
