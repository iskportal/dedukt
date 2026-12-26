import type { CallArg, Expr, Pattern, QuoteExpr, SourceSpan, Stmt } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { ResolvedModule } from '../semantics/index.ts';
import { symbolKey } from '../semantics/index.ts';
import { formatType, isLiftableType, makeExprType, type ExprType, type Type } from '../semantics/index.ts';

// ============================================================================
// Splice & Lift Type Validation (O3, [SYM-SPLICE-001], [KERN-QUOTE-002])
// ============================================================================

/**
 * Enforces `[SYM-SPLICE-001]` & O3: `splice { m }` requires `m : Expr<A>` with
 * NO implicit lifting of ordinary values into syntax.
 */
export function assertSpliceExprType(metaTy: Type, span: SourceSpan): Type {
  if (metaTy.kind !== 'Expr') {
    throw new DeduktDiagnosticError(
      'E4002',
      span,
      `splice requires 'Expr<T>' (no implicit lifting per O3; use explicit 'lift{x}'), got '${formatType(metaTy)}'`,
    );
  }
  return metaTy.inner;
}

/**
 * Enforces O3 explicit `lift{x} : Expr<T>`: requires `T` to satisfy `Liftable`.
 * Rejects non-liftable types (e.g. functions, `Expr<T>`, `Any`, mutable contexts)
 * with `E4010` (missing `Liftable<T>` witness).
 */
export function checkLiftType(argTy: Type, span: SourceSpan): ExprType {
  if (!isLiftableType(argTy)) {
    throw new DeduktDiagnosticError(
      'E4010',
      span,
      `missing witness 'Liftable<${formatType(argTy)}>': type '${formatType(argTy)}' cannot be lifted into Expr`,
    );
  }
  return makeExprType(argTy);
}

// ============================================================================
// Kernel Quotation Local-Capture Check ([KERN-QUOTE-002], E6003)
// ============================================================================

const LOCAL_SYMBOL_KINDS = new Set(['Param', 'Val', 'Mut', 'PatternBinder']);

/**
 * `[KERN-QUOTE-002]` (`X23-E6003`):
 * In a kernel / `Proof` term, the body of `quote { e }` MAY refer to global
 * constants and binders introduced inside `e`, and MAY capture an enclosing
 * local variable ONLY through `splice { m }`. Any direct reference to an
 * enclosing local variable is rejected with `E6003`.
 */
export function checkKernelQuoteCapture(
  quoteExpr: QuoteExpr,
  resolved: ResolvedModule,
  enclosingLocalSyms?: ReadonlySet<string>,
): void {
  walkQuotedBody(quoteExpr.inner, resolved, new Set<string>(), enclosingLocalSyms);
}

function walkQuotedBody(
  expr: Expr,
  resolved: ResolvedModule,
  innerBoundNames: ReadonlySet<string>,
  enclosingLocalSyms?: ReadonlySet<string>,
): void {
  switch (expr.kind) {
    case 'Ident': {
      if (innerBoundNames.has(expr.name)) return;
      const refs = resolved.identRefs.get(expr);
      if (!refs || refs.length === 0) return;
      const primary = refs[0];
      const key = symbolKey(primary.sym);
      const isEnclosingLocal =
        enclosingLocalSyms !== undefined
          ? enclosingLocalSyms.has(key)
          : LOCAL_SYMBOL_KINDS.has(primary.kind);
      if (isEnclosingLocal) {
        throw new DeduktDiagnosticError(
          'E6003',
          expr.span,
          `direct capture of enclosing local '${expr.name}' inside kernel quotation is forbidden ([KERN-QUOTE-002]); pass via 'splice { ... }'`,
        );
      }
      return;
    }

    case 'SpliceExpr':
      // Enclosing locals ARE allowed inside `splice { m }` because `m` runs at
      // the enclosing stage ([KERN-QUOTE-002]).
      return;

    case 'QuoteExpr':
      // Nested quote inherits the same inner-bound names; direct capture of
      // outer locals remains forbidden.
      walkQuotedBody(expr.inner, resolved, innerBoundNames, enclosingLocalSyms);
      return;

    case 'IntLit':
    case 'FloatLit':
    case 'BoolLit':
    case 'CharLit':
    case 'StringLit':
    case 'UnitLit':
    case 'MacroSymExpr':
    case 'InspectionExpr':
      return;

    case 'CallExpr':
      walkQuotedBody(expr.callee, resolved, innerBoundNames, enclosingLocalSyms);
      for (const arg of expr.args) {
        walkQuotedBody(arg.value, resolved, innerBoundNames, enclosingLocalSyms);
      }
      return;

    case 'TupleExpr':
      for (const el of expr.elements) {
        walkQuotedBody(el, resolved, innerBoundNames, enclosingLocalSyms);
      }
      return;

    case 'MemberAccess':
      walkQuotedBody(expr.receiver, resolved, innerBoundNames, enclosingLocalSyms);
      return;

    case 'IndexExpr':
      walkQuotedBody(expr.receiver, resolved, innerBoundNames, enclosingLocalSyms);
      for (const idx of expr.indices) {
        walkQuotedBody(idx, resolved, innerBoundNames, enclosingLocalSyms);
      }
      return;

    case 'CircumfixExpr':
      for (const arg of expr.args) {
        walkQuotedBody(arg, resolved, innerBoundNames, enclosingLocalSyms);
      }
      return;

    case 'SubscriptExpr':
    case 'SuperscriptExpr':
      walkQuotedBody(expr.base, resolved, innerBoundNames, enclosingLocalSyms);
      for (const arg of expr.args) {
        walkQuotedBody(arg.value, resolved, innerBoundNames, enclosingLocalSyms);
      }
      return;

    case 'JuxtaChain':
      for (const f of expr.factors) {
        walkQuotedBody(f, resolved, innerBoundNames, enclosingLocalSyms);
      }
      return;

    case 'SurfaceOpChain':
      for (const seg of expr.segments) {
        for (const op of seg.operands) {
          walkQuotedBody(op, resolved, innerBoundNames, enclosingLocalSyms);
        }
      }
      return;

    case 'LambdaExpr': {
      const next = new Set(innerBoundNames);
      for (const p of expr.params) {
        if (p.name && p.name !== '_') next.add(p.name);
      }
      walkQuotedBody(expr.body, resolved, next, enclosingLocalSyms);
      return;
    }

    case 'BlockExpr': {
      const next = new Set(innerBoundNames);
      for (const s of expr.stmts) {
        walkQuotedStmt(s, resolved, next, enclosingLocalSyms);
      }
      walkQuotedBody(expr.result, resolved, next, enclosingLocalSyms);
      return;
    }

    case 'IfExpr':
      walkQuotedBody(expr.cond, resolved, innerBoundNames, enclosingLocalSyms);
      walkQuotedBody(expr.thenBranch, resolved, innerBoundNames, enclosingLocalSyms);
      walkQuotedBody(expr.elseBranch, resolved, innerBoundNames, enclosingLocalSyms);
      return;

    case 'WhenExpr':
      if (expr.scrutinee) {
        walkQuotedBody(expr.scrutinee, resolved, innerBoundNames, enclosingLocalSyms);
      }
      for (const br of expr.branches) {
        const next = new Set(innerBoundNames);
        for (const p of br.patterns) collectPatBinders(p, next);
        if (br.guard) walkQuotedBody(br.guard, resolved, next, enclosingLocalSyms);
        walkQuotedBody(br.body, resolved, next, enclosingLocalSyms);
      }
      return;

    case 'ReturnExpr':
      if (expr.value) {
        walkQuotedBody(expr.value, resolved, innerBoundNames, enclosingLocalSyms);
      }
      return;

    case 'ThrowExpr':
      walkQuotedBody(expr.value, resolved, innerBoundNames, enclosingLocalSyms);
      return;
  }
}

function walkQuotedStmt(
  stmt: Stmt,
  resolved: ResolvedModule,
  bound: Set<string>,
  enclosingLocalSyms?: ReadonlySet<string>,
): void {
  switch (stmt.kind) {
    case 'ValBind':
    case 'MutBind':
      walkQuotedBody(stmt.init, resolved, bound, enclosingLocalSyms);
      if (stmt.name !== '_') bound.add(stmt.name);
      return;
    case 'MultiBind':
      walkQuotedBody(stmt.init, resolved, bound, enclosingLocalSyms);
      for (const n of stmt.names) {
        if (n !== '_') bound.add(n);
      }
      return;
    case 'ExprStmt':
      walkQuotedBody(stmt.expr, resolved, bound, enclosingLocalSyms);
      return;
    case 'ReturnExpr':
      if (stmt.value) walkQuotedBody(stmt.value, resolved, bound, enclosingLocalSyms);
      return;
    case 'ThrowExpr':
      walkQuotedBody(stmt.value, resolved, bound, enclosingLocalSyms);
      return;
    case 'DeclStmt':
      return;
  }
}

function collectPatBinders(pat: Pattern, out: Set<string>): void {
  if (pat.kind === 'BinderOrConstPat') {
    out.add(pat.name);
  } else if (pat.kind === 'DestructPat') {
    for (const sub of pat.subpats) collectPatBinders(sub, out);
  }
}

// ============================================================================
// Definitional Quote/Splice Cancellation & α-Equivalence ([KERN-QUOTE-001])
// ============================================================================

/**
 * Applies the normative Ch. 24.8 definitional equation:
 *   `quote q[splice(quote r)] ≡ quote q[r]`
 * without performing β/δ/ι reduction inside quoted bodies (`[KERN-QUOTE-001]`).
 */
export function normalizeQuoteSplice(expr: Expr): Expr {
  if (expr.kind === 'QuoteExpr') {
    return {
      ...expr,
      inner: cancelSpliceQuoteInBody(expr.inner),
    };
  }
  return expr;
}

function cancelSpliceQuoteInBody(expr: Expr): Expr {
  switch (expr.kind) {
    case 'SpliceExpr': {
      if (expr.metaExpr.kind === 'QuoteExpr') {
        return cancelSpliceQuoteInBody(expr.metaExpr.inner);
      }
      return { ...expr, metaExpr: normalizeQuoteSplice(expr.metaExpr) };
    }
    case 'QuoteExpr':
      return { ...expr, inner: cancelSpliceQuoteInBody(expr.inner) };
    case 'CallExpr':
      return {
        ...expr,
        callee: cancelSpliceQuoteInBody(expr.callee),
        args: expr.args.map((a) => ({ ...a, value: cancelSpliceQuoteInBody(a.value) })),
      };
    case 'TupleExpr':
      return { ...expr, elements: expr.elements.map(cancelSpliceQuoteInBody) };
    case 'MemberAccess':
      return { ...expr, receiver: cancelSpliceQuoteInBody(expr.receiver) };
    case 'IndexExpr':
      return {
        ...expr,
        receiver: cancelSpliceQuoteInBody(expr.receiver),
        indices: expr.indices.map(cancelSpliceQuoteInBody),
      };
    case 'LambdaExpr':
      return {
        ...expr,
        body: cancelSpliceQuoteInBody(expr.body) as typeof expr.body,
      };
    case 'BlockExpr':
      return {
        ...expr,
        stmts: expr.stmts.map((s) =>
          s.kind === 'ValBind' || s.kind === 'MutBind' || s.kind === 'MultiBind'
            ? { ...s, init: cancelSpliceQuoteInBody(s.init) }
            : s.kind === 'ExprStmt'
              ? { ...s, expr: cancelSpliceQuoteInBody(s.expr) }
              : s,
        ),
        result: cancelSpliceQuoteInBody(expr.result),
      };
    case 'IfExpr':
      return {
        ...expr,
        cond: cancelSpliceQuoteInBody(expr.cond),
        thenBranch: cancelSpliceQuoteInBody(expr.thenBranch) as typeof expr.thenBranch,
        elseBranch: cancelSpliceQuoteInBody(expr.elseBranch) as typeof expr.elseBranch,
      };
    default:
      return expr;
  }
}

/**
 * `[KERN-QUOTE-001]`: Two quotations are definitionally equal iff (after
 * `splice(quote r) -> r` cancellation) their bodies are α-equal; reduction
 * does NOT enter a quotation.
 */
export function alphaEqualExpr(
  a: Expr,
  b: Expr,
  envA: ReadonlyMap<string, number> = new Map(),
  envB: ReadonlyMap<string, number> = new Map(),
  depth = 0,
): boolean {
  const na = a.kind === 'QuoteExpr' ? normalizeQuoteSplice(a) : a;
  const nb = b.kind === 'QuoteExpr' ? normalizeQuoteSplice(b) : b;
  if (na.kind !== nb.kind) return false;

  switch (na.kind) {
    case 'Ident': {
      const bb = nb as typeof na;
      const idxA = envA.get(na.name);
      const idxB = envB.get(bb.name);
      if (idxA !== undefined || idxB !== undefined) {
        return idxA === idxB;
      }
      return na.name === bb.name;
    }
    case 'IntLit':
      return na.value === (nb as typeof na).value && na.suffix === (nb as typeof na).suffix;
    case 'FloatLit':
      return na.raw === (nb as typeof na).raw;
    case 'BoolLit':
      return na.value === (nb as typeof na).value;
    case 'CharLit':
      return na.scalar === (nb as typeof na).scalar;
    case 'StringLit':
      return na.value === (nb as typeof na).value;
    case 'UnitLit':
      return true;
    case 'QuoteExpr':
      return alphaEqualExpr(na.inner, (nb as typeof na).inner, envA, envB, depth);
    case 'SpliceExpr':
      return alphaEqualExpr(na.metaExpr, (nb as typeof na).metaExpr, envA, envB, depth);
    case 'CallExpr': {
      const bb = nb as typeof na;
      return (
        alphaEqualExpr(na.callee, bb.callee, envA, envB, depth) &&
        alphaEqualArgs(na.args, bb.args, envA, envB, depth)
      );
    }
    case 'TupleExpr': {
      const bb = nb as typeof na;
      return (
        na.isEmptyForm === bb.isEmptyForm &&
        na.elements.length === bb.elements.length &&
        na.elements.every((el, i) => alphaEqualExpr(el, bb.elements[i], envA, envB, depth))
      );
    }
    case 'MemberAccess': {
      const bb = nb as typeof na;
      return na.member === bb.member && alphaEqualExpr(na.receiver, bb.receiver, envA, envB, depth);
    }
    case 'IndexExpr': {
      const bb = nb as typeof na;
      return (
        alphaEqualExpr(na.receiver, bb.receiver, envA, envB, depth) &&
        na.indices.length === bb.indices.length &&
        na.indices.every((idx, i) => alphaEqualExpr(idx, bb.indices[i], envA, envB, depth))
      );
    }
    case 'LambdaExpr': {
      const bb = nb as typeof na;
      if (na.params.length !== bb.params.length) return false;
      const nextA = new Map(envA);
      const nextB = new Map(envB);
      let d = depth;
      for (let i = 0; i < na.params.length; i++) {
        const pa = na.params[i].name;
        const pb = bb.params[i].name;
        if (pa) nextA.set(pa, d);
        if (pb) nextB.set(pb, d);
        d++;
      }
      return alphaEqualExpr(na.body, bb.body, nextA, nextB, d);
    }
    case 'BlockExpr': {
      const bb = nb as typeof na;
      if (na.stmts.length !== bb.stmts.length) return false;
      const nextA = new Map(envA);
      const nextB = new Map(envB);
      let d = depth;
      for (let i = 0; i < na.stmts.length; i++) {
        const sa = na.stmts[i];
        const sb = bb.stmts[i];
        if (sa.kind !== sb.kind) return false;
        if (sa.kind === 'ValBind' && sb.kind === 'ValBind') {
          if (!alphaEqualExpr(sa.init, sb.init, nextA, nextB, d)) return false;
          nextA.set(sa.name, d);
          nextB.set(sb.name, d);
          d++;
        } else if (sa.kind === 'MutBind' && sb.kind === 'MutBind') {
          if (!alphaEqualExpr(sa.init, sb.init, nextA, nextB, d)) return false;
          nextA.set(sa.name, d);
          nextB.set(sb.name, d);
          d++;
        } else if (sa.kind === 'ExprStmt' && sb.kind === 'ExprStmt') {
          if (!alphaEqualExpr(sa.expr, sb.expr, nextA, nextB, d)) return false;
        } else {
          return false;
        }
      }
      return alphaEqualExpr(na.result, bb.result, nextA, nextB, d);
    }
    case 'IfExpr': {
      const bb = nb as typeof na;
      return (
        alphaEqualExpr(na.cond, bb.cond, envA, envB, depth) &&
        alphaEqualExpr(na.thenBranch, bb.thenBranch, envA, envB, depth) &&
        alphaEqualExpr(na.elseBranch, bb.elseBranch, envA, envB, depth)
      );
    }
    default:
      return false;
  }
}

function alphaEqualArgs(
  a: readonly CallArg[],
  b: readonly CallArg[],
  envA: ReadonlyMap<string, number>,
  envB: ReadonlyMap<string, number>,
  depth: number,
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i]; const bi = b[i];
    if (ai.kind !== bi.kind) return false;
    if (ai.kind === 'NamedArg' && bi.kind === 'NamedArg' && ai.name !== bi.name) {
      return false;
    }
    if (!alphaEqualExpr(ai.value, bi.value, envA, envB, depth)) return false;
  }
  return true;
}
