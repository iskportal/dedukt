import { ChainSegmentContext, ChainSeparatorContext, DeduktFileContext, JuxtaChainContext, OperatorChainContext, OperatorTokenContext, PipePlaceholderExprContext } from '../generated/DeduKtParser.ts';
import type { CallExpr, Expr, IfExpr, ModuleNode, OperatorTokenNode, SourceSpan, TypeExpr } from '../ast/index.ts';
import type { OperatorNotationEntry, PrecedenceDag, ScopedNotationPool } from './index.ts';
import { syntacticEqual } from './index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { mergeSpans } from '../frontend/index.ts';
import type { OperatorSpec } from './OperatorSpec.ts';
import { OperatorTable } from './OperatorTable.ts';
import type { ElaborateOptions } from './ElaborateOptions.ts';
import type { PendingInfixOp } from './PendingInfixOp.ts';
import type { ParsedSegment } from './ParsedSegment.ts';
import { CoreElaborator } from './CoreElaborator.ts';
import type { ElaboratedCandidate } from './ElaboratedCandidate.ts';
import type { SurfaceElaborateOptions } from './SurfaceElaborateOptions.ts';
import type { OperatorSegmentSplit } from './OperatorSegmentSplit.ts';
import { SurfaceElaborator } from './SurfaceElaborator.ts';
import type { PrecTreeNode } from './PrecTreeNode.ts';

/**
 * Normative Core built-in operator table (spec Ch. 19.4, tightest to loosest):
 *   7: unary `-`, `!`      (Prefix)
 *   6: `*`, `/`, `%`       (InfixLeft)
 *   5: `+`, `-`            (InfixLeft)
 *   4: `<`, `<=`, `>`, `>=` (InfixNonAssoc)
 *   3: `==`, `!=`          (InfixNonAssoc)
 *   2: `&&`                (InfixLeft, short-circuit IfExpr)
 *   1: `||`                (InfixLeft, short-circuit IfExpr)
 */
export const CORE_OPERATOR_SPECS: readonly OperatorSpec[] = [
  { symbol: '-', fixity: 'Prefix', precedence: 7, canonicalName: 'unary-' },
  { symbol: '!', fixity: 'Prefix', precedence: 7, canonicalName: '!' },

  { symbol: '*', fixity: 'InfixLeft', precedence: 6, canonicalName: '*' },
  { symbol: '/', fixity: 'InfixLeft', precedence: 6, canonicalName: '/' },
  { symbol: '%', fixity: 'InfixLeft', precedence: 6, canonicalName: '%' },

  { symbol: '+', fixity: 'InfixLeft', precedence: 5, canonicalName: '+' },
  { symbol: '-', fixity: 'InfixLeft', precedence: 5, canonicalName: '-' },

  { symbol: '<', fixity: 'InfixNonAssoc', precedence: 4, canonicalName: '<' },
  { symbol: '<=', fixity: 'InfixNonAssoc', precedence: 4, canonicalName: '<=' },
  { symbol: '>', fixity: 'InfixNonAssoc', precedence: 4, canonicalName: '>' },
  { symbol: '>=', fixity: 'InfixNonAssoc', precedence: 4, canonicalName: '>=' },

  { symbol: '==', fixity: 'InfixNonAssoc', precedence: 3, canonicalName: '==' },
  { symbol: '!=', fixity: 'InfixNonAssoc', precedence: 3, canonicalName: '!=' },

  { symbol: '&&', fixity: 'InfixLeft', precedence: 2, canonicalName: '&&', desugar: 'and' },
  { symbol: '||', fixity: 'InfixLeft', precedence: 1, canonicalName: '||', desugar: 'or' },
];

export const CORE_OPERATOR_TABLE = new OperatorTable(CORE_OPERATOR_SPECS);

export function elaborateCore(
  tree: DeduktFileContext,
  options: ElaborateOptions = {},
): ModuleNode {
  const elaborator = new CoreElaborator(options);
  return elaborator.elaborateFile(tree);
}

// ============================================================================
// AST Construction & Parse Tree Helpers
// ============================================================================

export function buildInfixExpr(op: PendingInfixOp, lhs: Expr, rhs: Expr): Expr {
  const span = mergeSpans(lhs.span, rhs.span);

  // Ch. 34.2: `&&` and `||` desugar to short-circuiting IfExpr.
  if (op.spec.desugar === 'and') {
    const ifNode: IfExpr = {
      kind: 'IfExpr',
      cond: lhs,
      thenBranch: { kind: 'BlockExpr', stmts: [], result: rhs, span: rhs.span },
      elseBranch: {
        kind: 'BlockExpr',
        stmts: [],
        result: { kind: 'BoolLit', value: false, span: op.span },
        span: op.span,
      },
      span,
    };
    return ifNode;
  }
  if (op.spec.desugar === 'or') {
    const ifNode: IfExpr = {
      kind: 'IfExpr',
      cond: lhs,
      thenBranch: {
        kind: 'BlockExpr',
        stmts: [],
        result: { kind: 'BoolLit', value: true, span: op.span },
        span: op.span,
      },
      elseBranch: { kind: 'BlockExpr', stmts: [], result: rhs, span: rhs.span },
      span,
    };
    return ifNode;
  }

  const call: CallExpr = {
    kind: 'CallExpr',
    callee: { kind: 'Ident', name: op.spec.canonicalName, span: op.span },
    typeArgs: [],
    args: [
      { kind: 'PositionalArg', value: lhs, span: lhs.span },
      { kind: 'PositionalArg', value: rhs, span: rhs.span },
    ],
    span,
  };
  return call;
}

export function splitSegmentChildren(seg: ChainSegmentContext): ParsedSegment {
  const leadingOps: OperatorTokenContext[] = [];
  const operands: JuxtaChainContext[] = [];
  const separators: ChainSeparatorContext[] = [];
  const trailingOps: OperatorTokenContext[] = [];

  let seenOperand = false;
  for (const child of seg.children ?? []) {
    if (child instanceof OperatorTokenContext) {
      if (!seenOperand) {
        leadingOps.push(child);
      } else {
        trailingOps.push(child);
      }
    } else if (child instanceof JuxtaChainContext) {
      seenOperand = true;
      operands.push(child);
    } else if (child instanceof ChainSeparatorContext) {
      separators.push(child);
    }
  }

  return { leadingOps, operands, separators, trailingOps };
}

/**
 * Checks whether `node` contains an explicit `_` (`PipePlaceholderExprContext`)
 * belonging to the current backtick continuation segment (stopping at nested
 * backtick continuation segments, which bind their own `_`).
 */
export function containsExplicitPlaceholder(node: unknown): boolean {
  if (node instanceof PipePlaceholderExprContext) {
    return true;
  }
  if (node instanceof OperatorChainContext) {
    const segs = node.chainSegment();
    // Only segment 0 of a nested backtick chain inherits the outer `_`.
    return segs.length > 0 && containsExplicitPlaceholder(segs[0]);
  }
  if (node && typeof node === 'object' && 'children' in node) {
    const children = (node as { children?: unknown[] }).children ?? [];
    for (const ch of children) {
      if (containsExplicitPlaceholder(ch)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Ch. 21 Step 2 (`PAR-02`, `PAR-10`): Enumerate all valid splits of a
 * multi-token `operatorToken+` sequence between two operands into:
 * `(0+ Postfix ops on eL, 1 Infix op or virtual JUXTA, 0+ Prefix ops on eR)`.
 * Rejects with `E5005` if zero valid splits exist.
 */
export function segmentOperatorSequence(
  tokens: readonly OperatorTokenNode[],
  pool: ScopedNotationPool,
  span: SourceSpan,
): OperatorSegmentSplit[] {
  const splits: OperatorSegmentSplit[] = [];
  const hasPostfix = (sym: string): boolean =>
    pool.getActiveEntries(sym).some((e) => e.fixity === 'Postfix');
  const hasPrefix = (sym: string): boolean =>
    pool.getActiveEntries(sym).some((e) => e.fixity === 'Prefix');
  const hasInfix = (sym: string): boolean =>
    pool.getActiveEntries(sym).some(
      (e) =>
        e.fixity === 'InfixLeft' ||
        e.fixity === 'InfixRight' ||
        e.fixity === 'InfixNonAssoc',
    );
  const hasJuxtaOp = pool
    .getActiveEntries()
    .some((e) => e.kind === 'OperatorNotation' && e.fixity === 'Juxtapose');

  for (let k = 0; k < tokens.length; k++) {
    const post = tokens.slice(0, k);
    const mid = tokens[k];
    const pre = tokens.slice(k + 1);
    if (
      post.every((t) => hasPostfix(t.text)) &&
      hasInfix(mid.text) &&
      pre.every((t) => hasPrefix(t.text))
    ) {
      splits.push({ postfixOps: post, infixOp: mid, prefixOps: pre });
    }
  }

  if (hasJuxtaOp && tokens.length >= 1) {
    for (let k = 0; k <= tokens.length; k++) {
      const post = tokens.slice(0, k);
      const pre = tokens.slice(k);
      if (post.every((t) => hasPostfix(t.text)) && pre.every((t) => hasPrefix(t.text))) {
        splits.push({ postfixOps: post, infixOp: null, prefixOps: pre });
      }
    }
  }

  if (splits.length === 0) {
    const text = tokens.map((t) => t.text).join(' ');
    throw new DeduktDiagnosticError(
      'E5005',
      span,
      `no valid operator split for sequence '${text}'`,
    );
  }
  return splits;
}

/**
 * Elaborate a single surface `Expr` under an active `ScopedNotationPool` using
 * Ch. 21 Steps 1–5 (pattern matching, juxtaposition expansion, multi-token
 * segmentation, precedence DAG trees, type-directed pruning, and uniqueness
 * gate `E5007`/`E5008`/`E5009`) with `(S, Γ, E)` memoization.
 */
export function elaborateSurfaceExpr(
  expr: Expr,
  pool: ScopedNotationPool,
  options: SurfaceElaborateOptions = {},
): ElaboratedCandidate {
  const elab = new SurfaceElaborator(pool, options);
  return elab.elaborateRoot(expr, options.expectedType ?? null);
}

/**
 * Elaborate every expression in a `ModuleNode` under an active `ScopedNotationPool`.
 */
export function elaborateSurfaceModule(
  mod: ModuleNode,
  pool: ScopedNotationPool,
  options: SurfaceElaborateOptions = {},
): ModuleNode {
  const elab = new SurfaceElaborator(pool, options);
  return elab.elaborateModule(mod);
}

export function buildPrecedenceTree(
  ops: readonly OperatorNotationEntry[],
  dag: PrecedenceDag,
  span: SourceSpan,
): PrecTreeNode {
  const valStack: PrecTreeNode[] = [{ kind: 'Leaf', operandIndex: 0 }];
  const opStack: OperatorNotationEntry[] = [];

  const reduceTop = (): void => {
    const op = opStack.pop()!;
    const right = valStack.pop()!;
    const left = valStack.pop()!;
    valStack.push({ kind: 'Bin', op, left, right });
  };

  for (let i = 0; i < ops.length; i++) {
    const nextOp = ops[i];
    while (opStack.length > 0) {
      const topOp = opStack[opStack.length - 1];
      // Throws E5002 (incomparable / mixed assoc) or E5006 (InfixNonAssoc chaining)
      const order = dag.checkOperatorPair(topOp, nextOp, span);
      if (order === 'tighter' || (order === 'equal' && topOp.fixity === 'InfixLeft')) {
        reduceTop();
      } else {
        break;
      }
    }
    opStack.push(nextOp);
    valStack.push({ kind: 'Leaf', operandIndex: i + 1 });
  }

  while (opStack.length > 0) {
    reduceTop();
  }
  return valStack[0];
}

export function cartesianProduct<T>(
  lists: readonly (readonly T[])[],
  budget: number,
  span: SourceSpan,
): T[][] {
  let acc: T[][] = [[]];
  for (const list of lists) {
    if (list.length === 0) return [];
    const next: T[][] = [];
    for (const prefix of acc) {
      for (const item of list) {
        next.push([...prefix, item]);
        if (next.length > budget) {
          throw new DeduktDiagnosticError(
            'E5009',
            span,
            `elaboration exploration budget exhausted (${budget} derivations)`,
          );
        }
      }
    }
    acc = next;
  }
  return acc;
}

export function deduplicateCandidates(
  cands: readonly ElaboratedCandidate[],
): ElaboratedCandidate[] {
  const out: ElaboratedCandidate[] = [];
  for (const c of cands) {
    if (!out.some((o) => o.type === c.type && syntacticEqual(o.expr, c.expr))) {
      out.push(c);
    }
  }
  return out;
}

export function exprMemoKey(expr: Expr): string {
  return `${expr.kind}@${expr.span.file ?? ''}:${expr.span.line}:${expr.span.col}:${expr.span.endLine}:${expr.span.endCol}`;
}

export function formatSimpleTypeName(ty: TypeExpr): string | null {
  if (ty.kind === 'NamedType' && ty.typeArgs.length === 0) {
    return ty.name.join('.');
  }
  return null;
}
