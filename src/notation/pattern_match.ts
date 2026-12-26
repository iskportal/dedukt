import type { BlockExpr, CallArg, Expr, NotationCategory, NotationDecl, NotationMetavar, OperatorTokenNode, SourceSpan, Stmt, SurfaceChainSegment, SurfaceChainSeparator, ValBind } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { PatternMatchResult } from './PatternMatchResult.ts';
import type { PatternMatchOptions } from './PatternMatchOptions.ts';
import type { GuardVal } from './GuardVal.ts';

// ============================================================================
// Syntactic Equality ([PATL-MATCH-001])
// ============================================================================

/**
 * Structural syntactic identity on AST expressions (ignoring source spans).
 * Used to enforce `[PATL-MATCH-001]` when a metavariable occurs multiple times
 * in a surface pattern (`pσ = e`).
 */
export function syntacticEqual(a: Expr, b: Expr): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'Ident':
      return a.name === (b as typeof a).name;
    case 'IntLit':
      return a.value === (b as typeof a).value && a.suffix === (b as typeof a).suffix;
    case 'FloatLit':
      return a.raw === (b as typeof a).raw;
    case 'BoolLit':
      return a.value === (b as typeof a).value;
    case 'CharLit':
      return a.scalar === (b as typeof a).scalar;
    case 'StringLit':
      return a.value === (b as typeof a).value;
    case 'UnitLit':
      return true;
    case 'MacroSymExpr':
      return a.name === (b as typeof a).name;
    case 'TupleExpr': {
      const bb = b as typeof a;
      return (
        a.isEmptyForm === bb.isEmptyForm &&
        a.elements.length === bb.elements.length &&
        a.elements.every((el, i) => syntacticEqual(el, bb.elements[i]))
      );
    }
    case 'CallExpr': {
      const bb = b as typeof a;
      return (
        syntacticEqual(a.callee, bb.callee) &&
        callArgsEqual(a.args, bb.args)
      );
    }
    case 'MemberAccess': {
      const bb = b as typeof a;
      return a.member === bb.member && syntacticEqual(a.receiver, bb.receiver);
    }
    case 'IndexExpr': {
      const bb = b as typeof a;
      return (
        syntacticEqual(a.receiver, bb.receiver) &&
        a.indices.length === bb.indices.length &&
        a.indices.every((idx, i) => syntacticEqual(idx, bb.indices[i]))
      );
    }
    case 'CircumfixExpr': {
      const bb = b as typeof a;
      return (
        a.delimiter === bb.delimiter &&
        a.args.length === bb.args.length &&
        a.args.every((arg, i) => syntacticEqual(arg, bb.args[i]))
      );
    }
    case 'SubscriptExpr':
    case 'SuperscriptExpr': {
      const bb = b as typeof a;
      return syntacticEqual(a.base, bb.base) && callArgsEqual(a.args, bb.args);
    }
    case 'JuxtaChain': {
      const bb = b as typeof a;
      return (
        a.factors.length === bb.factors.length &&
        a.factors.every((f, i) => syntacticEqual(f, bb.factors[i]))
      );
    }
    case 'InspectionExpr': {
      const bb = b as typeof a;
      return a.level === bb.level && opTokenEqual(a.operator, bb.operator);
    }
    case 'QuoteExpr':
      return syntacticEqual(a.inner, (b as typeof a).inner);
    case 'SpliceExpr':
      return syntacticEqual(a.metaExpr, (b as typeof a).metaExpr);
    case 'SurfaceOpChain': {
      const bb = b as typeof a;
      return (
        a.segments.length === bb.segments.length &&
        a.segments.every((seg, i) => chainSegmentEqual(seg, bb.segments[i]))
      );
    }
    case 'ReturnExpr': {
      const bb = b as typeof a;
      if (a.value === null && bb.value === null) return true;
      if (a.value === null || bb.value === null) return false;
      return syntacticEqual(a.value, bb.value);
    }
    case 'ThrowExpr':
      return syntacticEqual(a.value, (b as typeof a).value);
    case 'IfExpr': {
      const bb = b as typeof a;
      return (
        syntacticEqual(a.cond, bb.cond) &&
        syntacticEqual(a.thenBranch, bb.thenBranch) &&
        syntacticEqual(a.elseBranch, bb.elseBranch)
      );
    }
    case 'BlockExpr': {
      const bb = b as typeof a;
      return (
        a.stmts.length === bb.stmts.length &&
        syntacticEqual(a.result, bb.result)
      );
    }
    default:
      return false;
  }
}

function callArgsEqual(a: readonly CallArg[], b: readonly CallArg[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    const bi = b[i];
    if (ai.kind !== bi.kind) return false;
    if (ai.kind === 'NamedArg' && bi.kind === 'NamedArg' && ai.name !== bi.name) {
      return false;
    }
    if (!syntacticEqual(ai.value, bi.value)) return false;
  }
  return true;
}

function opTokenEqual(a: OperatorTokenNode, b: OperatorTokenNode): boolean {
  if (a.text !== b.text || a.isMacroSym !== b.isMacroSym) return false;
  if (a.attachments.length !== b.attachments.length) return false;
  for (let i = 0; i < a.attachments.length; i++) {
    if (a.attachments[i].script !== b.attachments[i].script) return false;
    if (!callArgsEqual(a.attachments[i].args, b.attachments[i].args)) return false;
  }
  return true;
}

function chainSegmentEqual(a: SurfaceChainSegment, b: SurfaceChainSegment): boolean {
  if (
    a.leadingOps.length !== b.leadingOps.length ||
    a.operands.length !== b.operands.length ||
    a.separators.length !== b.separators.length ||
    a.trailingOps.length !== b.trailingOps.length
  ) {
    return false;
  }
  if (!a.leadingOps.every((op, i) => opTokenEqual(op, b.leadingOps[i]))) return false;
  if (!a.operands.every((op, i) => syntacticEqual(op, b.operands[i]))) return false;
  if (!a.trailingOps.every((op, i) => opTokenEqual(op, b.trailingOps[i]))) return false;
  for (let i = 0; i < a.separators.length; i++) {
    const sa = a.separators[i];
    const sb = b.separators[i];
    if (sa.kind !== sb.kind) return false;
    if (sa.kind === 'OpSep' && sb.kind === 'OpSep') {
      if (sa.operators.length !== sb.operators.length) return false;
      if (!sa.operators.every((op, j) => opTokenEqual(op, sb.operators[j]))) return false;
    }
  }
  return true;
}

// ============================================================================
// Syntactic Category Validation ([PATL-DECL-002])
// ============================================================================

export function matchesCategory(category: NotationCategory, expr: Expr): boolean {
  switch (category) {
    case 'Term':
      return true;
    case 'Name':
      return expr.kind === 'Ident';
    case 'Literal':
      return (
        expr.kind === 'IntLit' ||
        expr.kind === 'FloatLit' ||
        expr.kind === 'BoolLit' ||
        expr.kind === 'CharLit' ||
        expr.kind === 'StringLit' ||
        expr.kind === 'UnitLit'
      );
    case 'Index':
      return expr.kind === 'Ident' || expr.kind === 'IntLit';
  }
}

// ============================================================================
// Left-to-Right Surface-Tree Pattern Matcher ([PATL-MATCH-001..002])
// ============================================================================

/**
 * Match `subject` against `decl.pattern` left-to-right.
 * Returns `{ decl, bindings, surfaceOrder }` on success, or `null` on mismatch.
 * Propagates `E4008` (conversion fuel exhausted, `[PATL-MATCH-002]`) and
 * `E5011` (unevaluable compile-time `if` guard, `[PATL-DECL-003]`).
 */
export function matchSurfacePattern(
  decl: NotationDecl,
  subject: Expr,
  options: PatternMatchOptions = {},
): PatternMatchResult | null {
  const metavarMap = new Map<string, NotationMetavar>();
  for (const mv of decl.metavars) {
    metavarMap.set(mv.name, mv);
  }

  const bindings = new Map<string, Expr>();
  const surfaceOrder: string[] = [];

  const matched = matchExpr(
    decl.pattern,
    subject,
    metavarMap,
    bindings,
    surfaceOrder,
    options,
  );
  if (!matched) return null;

  // Evaluate optional compile-time `if (cond)` guard ([PATL-DECL-002..003])
  if (decl.guard !== null) {
    const ok = options.evalGuard
      ? options.evalGuard(decl.guard, bindings)
      : evaluateCompileTimeGuard(decl.guard, bindings);
    if (!ok) return null;
  }

  return { decl, bindings, surfaceOrder };
}

function matchExpr(
  pat: Expr,
  subj: Expr,
  metavars: ReadonlyMap<string, NotationMetavar>,
  bindings: Map<string, Expr>,
  surfaceOrder: string[],
  options: PatternMatchOptions,
): boolean {
  // Metavariable or constant identifier
  if (pat.kind === 'Ident') {
    const mv = metavars.get(pat.name);
    if (mv) {
      const existing = bindings.get(mv.name);
      if (existing !== undefined) {
        // [PATL-MATCH-001]: bound metavariable requires syntactic identity
        return syntacticEqual(existing, subj);
      }
      // [PATL-DECL-002]: syntactic category check
      if (!matchesCategory(mv.category, subj)) {
        return false;
      }
      // [PATL-MATCH-002]: type & property constraints (E4008 propagates)
      if (options.checkTypeConstraint) {
        for (const tc of mv.typeConstraints) {
          if (!options.checkTypeConstraint(subj, tc)) return false;
        }
      }
      if (options.checkPropertyConstraint) {
        for (const pc of mv.propertyConstraints) {
          if (!options.checkPropertyConstraint(subj, pc)) return false;
        }
      }
      bindings.set(mv.name, subj);
      surfaceOrder.push(mv.name);
      return true;
    }

    // Constant identifier: must match same symbol
    if (subj.kind !== 'Ident') return false;
    return options.sameConstantSymbol
      ? options.sameConstantSymbol(pat.name, subj.name)
      : pat.name === subj.name;
  }

  if (pat.kind !== subj.kind) return false;

  switch (pat.kind) {
    case 'IntLit':
    case 'FloatLit':
    case 'BoolLit':
    case 'CharLit':
    case 'StringLit':
    case 'UnitLit':
    case 'MacroSymExpr':
      return syntacticEqual(pat, subj);

    case 'CircumfixExpr': {
      const s = subj as typeof pat;
      if (pat.delimiter !== s.delimiter || pat.args.length !== s.args.length) {
        return false;
      }
      for (let i = 0; i < pat.args.length; i++) {
        if (!matchExpr(pat.args[i], s.args[i], metavars, bindings, surfaceOrder, options)) {
          return false;
        }
      }
      return true;
    }

    case 'SubscriptExpr':
    case 'SuperscriptExpr': {
      const s = subj as typeof pat;
      if (!matchExpr(pat.base, s.base, metavars, bindings, surfaceOrder, options)) {
        return false;
      }
      return matchCallArgs(pat.args, s.args, metavars, bindings, surfaceOrder, options);
    }

    case 'JuxtaChain': {
      const s = subj as typeof pat;
      if (pat.factors.length !== s.factors.length) return false;
      for (let i = 0; i < pat.factors.length; i++) {
        if (!matchExpr(pat.factors[i], s.factors[i], metavars, bindings, surfaceOrder, options)) {
          return false;
        }
      }
      return true;
    }

    case 'CallExpr': {
      const s = subj as typeof pat;
      if (!matchExpr(pat.callee, s.callee, metavars, bindings, surfaceOrder, options)) {
        return false;
      }
      return matchCallArgs(pat.args, s.args, metavars, bindings, surfaceOrder, options);
    }

    case 'MemberAccess': {
      const s = subj as typeof pat;
      return (
        pat.member === s.member &&
        matchExpr(pat.receiver, s.receiver, metavars, bindings, surfaceOrder, options)
      );
    }

    case 'IndexExpr': {
      const s = subj as typeof pat;
      if (pat.indices.length !== s.indices.length) return false;
      if (!matchExpr(pat.receiver, s.receiver, metavars, bindings, surfaceOrder, options)) {
        return false;
      }
      for (let i = 0; i < pat.indices.length; i++) {
        if (!matchExpr(pat.indices[i], s.indices[i], metavars, bindings, surfaceOrder, options)) {
          return false;
        }
      }
      return true;
    }

    case 'TupleExpr': {
      const s = subj as typeof pat;
      if (pat.isEmptyForm !== s.isEmptyForm || pat.elements.length !== s.elements.length) {
        return false;
      }
      for (let i = 0; i < pat.elements.length; i++) {
        if (!matchExpr(pat.elements[i], s.elements[i], metavars, bindings, surfaceOrder, options)) {
          return false;
        }
      }
      return true;
    }

    case 'SurfaceOpChain': {
      const s = subj as typeof pat;
      if (pat.segments.length !== s.segments.length) return false;
      for (let i = 0; i < pat.segments.length; i++) {
        if (!matchChainSegment(pat.segments[i], s.segments[i], metavars, bindings, surfaceOrder, options)) {
          return false;
        }
      }
      return true;
    }

    case 'QuoteExpr':
      return matchExpr(pat.inner, (subj as typeof pat).inner, metavars, bindings, surfaceOrder, options);

    case 'SpliceExpr':
      return matchExpr(pat.metaExpr, (subj as typeof pat).metaExpr, metavars, bindings, surfaceOrder, options);

    default:
      return false;
  }
}

function matchCallArgs(
  patArgs: readonly CallArg[],
  subjArgs: readonly CallArg[],
  metavars: ReadonlyMap<string, NotationMetavar>,
  bindings: Map<string, Expr>,
  surfaceOrder: string[],
  options: PatternMatchOptions,
): boolean {
  if (patArgs.length !== subjArgs.length) return false;
  for (let i = 0; i < patArgs.length; i++) {
    const pa = patArgs[i];
    const sa = subjArgs[i];
    if (pa.kind !== sa.kind) return false;
    if (pa.kind === 'NamedArg' && sa.kind === 'NamedArg' && pa.name !== sa.name) {
      return false;
    }
    if (!matchExpr(pa.value, sa.value, metavars, bindings, surfaceOrder, options)) {
      return false;
    }
  }
  return true;
}

function matchOpToken(
  patOp: OperatorTokenNode,
  subjOp: OperatorTokenNode,
  metavars: ReadonlyMap<string, NotationMetavar>,
  bindings: Map<string, Expr>,
  surfaceOrder: string[],
  options: PatternMatchOptions,
): boolean {
  if (patOp.text !== subjOp.text || patOp.isMacroSym !== subjOp.isMacroSym) {
    return false;
  }
  if (patOp.attachments.length !== subjOp.attachments.length) return false;
  for (let i = 0; i < patOp.attachments.length; i++) {
    if (patOp.attachments[i].script !== subjOp.attachments[i].script) return false;
    if (
      !matchCallArgs(
        patOp.attachments[i].args,
        subjOp.attachments[i].args,
        metavars,
        bindings,
        surfaceOrder,
        options,
      )
    ) {
      return false;
    }
  }
  return true;
}

function matchChainSegment(
  pat: SurfaceChainSegment,
  subj: SurfaceChainSegment,
  metavars: ReadonlyMap<string, NotationMetavar>,
  bindings: Map<string, Expr>,
  surfaceOrder: string[],
  options: PatternMatchOptions,
): boolean {
  if (
    pat.leadingOps.length !== subj.leadingOps.length ||
    pat.operands.length !== subj.operands.length ||
    pat.separators.length !== subj.separators.length ||
    pat.trailingOps.length !== subj.trailingOps.length
  ) {
    return false;
  }
  for (let i = 0; i < pat.leadingOps.length; i++) {
    if (!matchOpToken(pat.leadingOps[i], subj.leadingOps[i], metavars, bindings, surfaceOrder, options)) {
      return false;
    }
  }
  for (let i = 0; i < pat.operands.length; i++) {
    if (!matchExpr(pat.operands[i], subj.operands[i], metavars, bindings, surfaceOrder, options)) {
      return false;
    }
    if (i < pat.separators.length) {
      if (!matchSeparator(pat.separators[i], subj.separators[i], metavars, bindings, surfaceOrder, options)) {
        return false;
      }
    }
  }
  for (let i = 0; i < pat.trailingOps.length; i++) {
    if (!matchOpToken(pat.trailingOps[i], subj.trailingOps[i], metavars, bindings, surfaceOrder, options)) {
      return false;
    }
  }
  return true;
}

function matchSeparator(
  pat: SurfaceChainSeparator,
  subj: SurfaceChainSeparator,
  metavars: ReadonlyMap<string, NotationMetavar>,
  bindings: Map<string, Expr>,
  surfaceOrder: string[],
  options: PatternMatchOptions,
): boolean {
  if (pat.kind !== subj.kind) return false;
  if (pat.kind === 'OpSep' && subj.kind === 'OpSep') {
    if (pat.operators.length !== subj.operators.length) return false;
    for (let i = 0; i < pat.operators.length; i++) {
      if (!matchOpToken(pat.operators[i], subj.operators[i], metavars, bindings, surfaceOrder, options)) {
        return false;
      }
    }
  }
  return true;
}

export function evaluateCompileTimeGuard(
  guard: Expr,
  bindings: ReadonlyMap<string, Expr>,
): boolean {
  const val = evalGuardExpr(guard, bindings);
  if (typeof val !== 'boolean') {
    throw new DeduktDiagnosticError(
      'E5011',
      guard.span,
      `notation guard must evaluate to Bool at compile time`,
    );
  }
  return val;
}

function evalGuardExpr(expr: Expr, bindings: ReadonlyMap<string, Expr>): GuardVal {
  switch (expr.kind) {
    case 'BoolLit':
      return expr.value;
    case 'IntLit':
      return expr.value;
    case 'StringLit':
      return expr.value;
    case 'Ident': {
      const bound = bindings.get(expr.name);
      if (!bound) {
        throw new DeduktDiagnosticError(
          'E5011',
          expr.span,
          `unevaluable identifier '${expr.name}' in compile-time notation guard`,
        );
      }
      if (bound.kind === 'IntLit') return bound.value;
      if (bound.kind === 'BoolLit') return bound.value;
      if (bound.kind === 'StringLit') return bound.value;
      throw new DeduktDiagnosticError(
        'E5011',
        expr.span,
        `metavariable '${expr.name}' is not a compile-time constant in notation guard`,
      );
    }
    case 'SurfaceOpChain': {
      if (expr.segments.length !== 1) {
        throw new DeduktDiagnosticError('E5011', expr.span, 'unsupported backtick in notation guard');
      }
      const seg = expr.segments[0];
      if (seg.leadingOps.length === 1 && seg.operands.length === 1 && seg.separators.length === 0) {
        const op = seg.leadingOps[0].text;
        const v = evalGuardExpr(seg.operands[0], bindings);
        if (op === '!' && typeof v === 'boolean') return !v;
        if (op === '-' && typeof v === 'bigint') return -v;
        throw new DeduktDiagnosticError('E5011', expr.span, `cannot evaluate unary '${op}' in guard`);
      }
      if (seg.leadingOps.length === 0 && seg.trailingOps.length === 0 && seg.operands.length === 2 && seg.separators.length === 1) {
        const sep = seg.separators[0];
        if (sep.kind === 'OpSep' && sep.operators.length === 1) {
          const op = sep.operators[0].text;
          const lhs = evalGuardExpr(seg.operands[0], bindings);
          const rhs = evalGuardExpr(seg.operands[1], bindings);
          return evalGuardBinary(op, lhs, rhs, expr.span);
        }
      }
      throw new DeduktDiagnosticError('E5011', expr.span, 'unevaluable operator chain in notation guard');
    }
    case 'CallExpr': {
      if (expr.callee.kind === 'Ident' && expr.args.length === 2) {
        const lhs = evalGuardExpr(expr.args[0].value, bindings);
        const rhs = evalGuardExpr(expr.args[1].value, bindings);
        return evalGuardBinary(expr.callee.name, lhs, rhs, expr.span);
      }
      if (expr.callee.kind === 'Ident' && expr.args.length === 1) {
        const v = evalGuardExpr(expr.args[0].value, bindings);
        if (expr.callee.name === '!' && typeof v === 'boolean') return !v;
        if (expr.callee.name === 'unary-' && typeof v === 'bigint') return -v;
      }
      throw new DeduktDiagnosticError('E5011', expr.span, 'unevaluable call in notation guard');
    }
    default:
      throw new DeduktDiagnosticError(
        'E5011',
        expr.span,
        `unevaluable ${expr.kind} in compile-time notation guard`,
      );
  }
}

function evalGuardBinary(
  op: string,
  lhs: GuardVal,
  rhs: GuardVal,
  span: SourceSpan,
): GuardVal {
  if (typeof lhs === 'bigint' && typeof rhs === 'bigint') {
    switch (op) {
      case '+': return lhs + rhs;
      case '-': return lhs - rhs;
      case '*': return lhs * rhs;
      case '/':
        if (rhs === 0n) throw new DeduktDiagnosticError('E5011', span, 'division by zero in notation guard');
        return lhs / rhs;
      case '%':
        if (rhs === 0n) throw new DeduktDiagnosticError('E5011', span, 'modulo by zero in notation guard');
        return lhs % rhs;
      case '<': return lhs < rhs;
      case '<=': return lhs <= rhs;
      case '>': return lhs > rhs;
      case '>=': return lhs >= rhs;
      case '==': return lhs === rhs;
      case '!=': return lhs !== rhs;
    }
  }
  if (typeof lhs === 'boolean' && typeof rhs === 'boolean') {
    switch (op) {
      case '&&': return lhs && rhs;
      case '||': return lhs || rhs;
      case '==': return lhs === rhs;
      case '!=': return lhs !== rhs;
    }
  }
  if (typeof lhs === 'string' && typeof rhs === 'string') {
    if (op === '==') return lhs === rhs;
    if (op === '!=') return lhs !== rhs;
  }
  throw new DeduktDiagnosticError('E5011', span, `unevaluable binary operator '${op}' in notation guard`);
}

// ============================================================================
// Target Instantiation with Surface-Order Preservation ([PATL-TRAN-001..003])
// ============================================================================

let nextNotTmpId = 1;

/**
 * Instantiate `decl.target` with `bindings`.
 * `[PATL-TRAN-002]`: When target evaluation order differs from `surfaceOrder`
 * and any bound subexpression is non-trivial, binds temporaries in exact
 * `surfaceOrder` inside a `BlockExpr` so each subexpression evaluates once
 * in surface order.
 * `[PATL-TRAN-003]`: The returned target is NOT re-matched against notations.
 */
export function instantiateTarget(
  decl: NotationDecl,
  bindings: ReadonlyMap<string, Expr>,
  surfaceOrder: readonly string[],
  siteSpan: SourceSpan,
): Expr {
  const metavarSet = new Set(decl.metavars.map((m) => m.name));
  const targetOrder: string[] = [];
  collectTargetOrder(decl.target, metavarSet, targetOrder);

  const orderDiffers =
    surfaceOrder.length > 1 &&
    (targetOrder.length !== surfaceOrder.length ||
      surfaceOrder.some((name, i) => targetOrder[i] !== name));

  const hasNonTrivial = surfaceOrder.some((name) => {
    const e = bindings.get(name);
    return e !== undefined && !isTrivialExpr(e);
  });

  if (orderDiffers && hasNonTrivial) {
    const stmts: Stmt[] = [];
    const tmpBindings = new Map<string, Expr>();
    for (const name of surfaceOrder) {
      const bound = bindings.get(name)!;
      const tmpName = `__not_tmp_${nextNotTmpId++}`;
      const bindStmt: ValBind = {
        kind: 'ValBind',
        name: tmpName,
        isLocal: true,
        typeAnn: null,
        init: bound,
        span: bound.span,
      };
      stmts.push(bindStmt);
      tmpBindings.set(name, { kind: 'Ident', name: tmpName, span: bound.span });
    }
    const result = substituteExpr(decl.target, tmpBindings, siteSpan);
    const blk: BlockExpr = {
      kind: 'BlockExpr',
      stmts,
      result,
      span: siteSpan,
    };
    return blk;
  }

  return substituteExpr(decl.target, bindings, siteSpan);
}

function isTrivialExpr(e: Expr): boolean {
  return (
    e.kind === 'Ident' ||
    e.kind === 'IntLit' ||
    e.kind === 'FloatLit' ||
    e.kind === 'BoolLit' ||
    e.kind === 'CharLit' ||
    e.kind === 'StringLit' ||
    e.kind === 'UnitLit'
  );
}

function collectTargetOrder(
  expr: Expr,
  metavars: ReadonlySet<string>,
  out: string[],
): void {
  switch (expr.kind) {
    case 'Ident':
      if (metavars.has(expr.name)) out.push(expr.name);
      return;
    case 'CallExpr':
      collectTargetOrder(expr.callee, metavars, out);
      for (const arg of expr.args) collectTargetOrder(arg.value, metavars, out);
      return;
    case 'MemberAccess':
      collectTargetOrder(expr.receiver, metavars, out);
      return;
    case 'IndexExpr':
      collectTargetOrder(expr.receiver, metavars, out);
      for (const idx of expr.indices) collectTargetOrder(idx, metavars, out);
      return;
    case 'TupleExpr':
      for (const el of expr.elements) collectTargetOrder(el, metavars, out);
      return;
    case 'CircumfixExpr':
      for (const arg of expr.args) collectTargetOrder(arg, metavars, out);
      return;
    case 'SubscriptExpr':
    case 'SuperscriptExpr':
      collectTargetOrder(expr.base, metavars, out);
      for (const arg of expr.args) collectTargetOrder(arg.value, metavars, out);
      return;
    case 'JuxtaChain':
      for (const f of expr.factors) collectTargetOrder(f, metavars, out);
      return;
    default:
      return;
  }
}

function substituteExpr(
  expr: Expr,
  bindings: ReadonlyMap<string, Expr>,
  siteSpan: SourceSpan,
): Expr {
  switch (expr.kind) {
    case 'Ident':
      return bindings.get(expr.name) ?? { ...expr, span: siteSpan };
    case 'CallExpr':
      return {
        ...expr,
        callee: substituteExpr(expr.callee, bindings, siteSpan),
        args: expr.args.map((a) => ({
          ...a,
          value: substituteExpr(a.value, bindings, siteSpan),
        })),
        span: siteSpan,
      };
    case 'MemberAccess':
      return {
        ...expr,
        receiver: substituteExpr(expr.receiver, bindings, siteSpan),
        span: siteSpan,
      };
    case 'IndexExpr':
      return {
        ...expr,
        receiver: substituteExpr(expr.receiver, bindings, siteSpan),
        indices: expr.indices.map((idx) => substituteExpr(idx, bindings, siteSpan)),
        span: siteSpan,
      };
    case 'TupleExpr':
      return {
        ...expr,
        elements: expr.elements.map((el) => substituteExpr(el, bindings, siteSpan)),
        span: siteSpan,
      };
    case 'CircumfixExpr':
      return {
        ...expr,
        args: expr.args.map((arg) => substituteExpr(arg, bindings, siteSpan)),
        span: siteSpan,
      };
    case 'SubscriptExpr':
    case 'SuperscriptExpr':
      return {
        ...expr,
        base: substituteExpr(expr.base, bindings, siteSpan),
        args: expr.args.map((a) => ({
          ...a,
          value: substituteExpr(a.value, bindings, siteSpan),
        })),
        span: siteSpan,
      };
    case 'JuxtaChain':
      return {
        ...expr,
        factors: expr.factors.map((f) => substituteExpr(f, bindings, siteSpan)),
        span: siteSpan,
      };
    default:
      return expr;
  }
}
