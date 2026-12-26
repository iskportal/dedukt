import { DeduktFileContext } from '../generated/DeduKtParser.ts';
import type { Expr, ModuleNode, OperatorTokenNode, Pattern, SourceSpan } from '../ast/index.ts';
import type { TokenLike } from './TokenLike.ts';
import type { RuleContextLike } from './RuleContextLike.ts';
import type { LowerOptions } from './LowerOptions.ts';
import { CoreLowerer } from './CoreLowerer.ts';

function unicodeLength(s: string): number {
  let count = 0;
  for (const _ of s) count++;
  return count;
}

export function spanFromTokens(
  start: TokenLike | null,
  stop: TokenLike | null,
  file?: string,
): SourceSpan {
  const s = start ?? { line: 1, column: 0, text: '' };
  const e = stop ?? s;
  const line = s.line;
  const col = s.column + 1;
  const stopText = e.text ?? '';
  let endLine = e.line;
  let endCol: number;
  if (stopText.includes('\n')) {
    const parts = stopText.split('\n');
    endLine = e.line + parts.length - 1;
    endCol = 1 + unicodeLength(parts[parts.length - 1]);
  } else {
    endCol = e.column + 1 + unicodeLength(stopText);
  }
  return file !== undefined
    ? { line, col, endLine, endCol, file }
    : { line, col, endLine, endCol };
}

export function spanOf(ctx: RuleContextLike, file?: string): SourceSpan {
  return spanFromTokens(ctx.start, ctx.stop, file);
}

export function mergeSpans(a: SourceSpan, b: SourceSpan): SourceSpan {
  return a.file !== undefined
    ? { line: a.line, col: a.col, endLine: b.endLine, endCol: b.endCol, file: a.file }
    : { line: a.line, col: a.col, endLine: b.endLine, endCol: b.endCol };
}

export function lowerCore(
  tree: DeduktFileContext,
  options: LowerOptions = {},
): ModuleNode {
  const lowerer = new CoreLowerer(
    options.file,
    options.hooks,
    options.allowSurface ?? false,
    options.knownNames,
    options.allowTry ?? false,
  );
  return lowerer.lowerFile(tree);
}

/**
 * Milestone M7 entry point: lowers Core plus Notation, Circumfix, Scripts,
 * Juxtaposition, Inspection, and Quotation/Splice surface AST nodes while
 * keeping explicit UnsupportedNodeError for unimplemented Proof/Concurrency
 * constructs.
 */
export function lowerSurface(
  tree: DeduktFileContext,
  options: Omit<LowerOptions, 'allowSurface'> = {},
): ModuleNode {
  return lowerCore(tree, { ...options, allowSurface: true });
}

// ============================================================================
// Core Lowerer Implementation
// ============================================================================

export const NOTATION_CATEGORIES: ReadonlySet<string> = new Set([
  'Term',
  'Name',
  'Literal',
  'Index',
]);

// ============================================================================
// String / Char Escape Decoder (DeduKtLexer.g4 ESCAPE_SEQ)
// ============================================================================

export function unescapeLiteralBody(body: string): string {
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = body[++i];
    switch (next) {
      case 'b': out += '\b'; break;
      case 't': out += '\t'; break;
      case 'n': out += '\n'; break;
      case 'f': out += '\f'; break;
      case 'r': out += '\r'; break;
      case '"': out += '"'; break;
      case "'": out += "'"; break;
      case '\\': out += '\\'; break;
      case '$': out += '$'; break;
      case 'u': {
        if (body[i + 1] === '{') {
          const closeIdx = body.indexOf('}', i + 2);
          const hex = body.slice(i + 2, closeIdx);
          out += String.fromCodePoint(parseInt(hex, 16));
          i = closeIdx;
        } else {
          const hex = body.slice(i + 1, i + 5);
          out += String.fromCodePoint(parseInt(hex, 16));
          i += 4;
        }
        break;
      }
      default:
        out += next ?? '';
    }
  }
  return out;
}

// ============================================================================
// Notation Identifier Occurrence Walker ([PATL-DECL-001], [PATL-DECL-003])
// ============================================================================

export function collectIdentOccurrences(
  expr: Expr,
  counts: Map<string, number>,
  firstSpans: Map<string, SourceSpan>,
  shadowed: ReadonlySet<string>,
): void {
  switch (expr.kind) {
    case 'Ident': {
      if (!shadowed.has(expr.name)) {
        counts.set(expr.name, (counts.get(expr.name) ?? 0) + 1);
        if (!firstSpans.has(expr.name)) {
          firstSpans.set(expr.name, expr.span);
        }
      }
      return;
    }
    case 'IntLit':
    case 'FloatLit':
    case 'BoolLit':
    case 'CharLit':
    case 'StringLit':
    case 'UnitLit':
    case 'MacroSymExpr':
      return;
    case 'TupleExpr':
      for (const el of expr.elements) {
        collectIdentOccurrences(el, counts, firstSpans, shadowed);
      }
      return;
    case 'CallExpr':
      collectIdentOccurrences(expr.callee, counts, firstSpans, shadowed);
      for (const arg of expr.args) {
        collectIdentOccurrences(arg.value, counts, firstSpans, shadowed);
      }
      return;
    case 'MemberAccess':
      collectIdentOccurrences(expr.receiver, counts, firstSpans, shadowed);
      return;
    case 'IndexExpr':
      collectIdentOccurrences(expr.receiver, counts, firstSpans, shadowed);
      for (const idx of expr.indices) {
        collectIdentOccurrences(idx, counts, firstSpans, shadowed);
      }
      return;
    case 'CircumfixExpr':
      for (const arg of expr.args) {
        collectIdentOccurrences(arg, counts, firstSpans, shadowed);
      }
      return;
    case 'SubscriptExpr':
    case 'SuperscriptExpr':
      collectIdentOccurrences(expr.base, counts, firstSpans, shadowed);
      for (const arg of expr.args) {
        collectIdentOccurrences(arg.value, counts, firstSpans, shadowed);
      }
      return;
    case 'JuxtaChain':
      for (const f of expr.factors) {
        collectIdentOccurrences(f, counts, firstSpans, shadowed);
      }
      return;
    case 'InspectionExpr':
      collectOpTokenIdents(expr.operator, counts, firstSpans, shadowed);
      return;
    case 'QuoteExpr':
      collectIdentOccurrences(expr.inner, counts, firstSpans, shadowed);
      return;
    case 'SpliceExpr':
      collectIdentOccurrences(expr.metaExpr, counts, firstSpans, shadowed);
      return;
    case 'SurfaceOpChain':
      for (const seg of expr.segments) {
        for (const op of seg.leadingOps) {
          collectOpTokenIdents(op, counts, firstSpans, shadowed);
        }
        for (const operand of seg.operands) {
          collectIdentOccurrences(operand, counts, firstSpans, shadowed);
        }
        for (const sep of seg.separators) {
          if (sep.kind === 'OpSep') {
            for (const op of sep.operators) {
              collectOpTokenIdents(op, counts, firstSpans, shadowed);
            }
          }
        }
        for (const op of seg.trailingOps) {
          collectOpTokenIdents(op, counts, firstSpans, shadowed);
        }
      }
      return;
    case 'IfExpr':
      collectIdentOccurrences(expr.cond, counts, firstSpans, shadowed);
      collectIdentOccurrences(expr.thenBranch, counts, firstSpans, shadowed);
      collectIdentOccurrences(expr.elseBranch, counts, firstSpans, shadowed);
      return;
    case 'WhenExpr':
      if (expr.scrutinee) {
        collectIdentOccurrences(expr.scrutinee, counts, firstSpans, shadowed);
      }
      for (const br of expr.branches) {
        const nextShadowed = new Set(shadowed);
        for (const p of br.patterns) {
          collectPatternBinders(p, nextShadowed);
        }
        if (br.guard) {
          collectIdentOccurrences(br.guard, counts, firstSpans, nextShadowed);
        }
        collectIdentOccurrences(br.body, counts, firstSpans, nextShadowed);
      }
      return;
    case 'LambdaExpr': {
      const nextShadowed = new Set(shadowed);
      for (const p of expr.params) {
        if (p.name) nextShadowed.add(p.name);
      }
      collectIdentOccurrences(expr.body, counts, firstSpans, nextShadowed);
      return;
    }
    case 'BlockExpr': {
      const nextShadowed = new Set(shadowed);
      for (const s of expr.stmts) {
        if (s.kind === 'ValBind' || s.kind === 'MutBind') {
          collectIdentOccurrences(s.init, counts, firstSpans, nextShadowed);
          nextShadowed.add(s.name);
        } else if (s.kind === 'MultiBind') {
          collectIdentOccurrences(s.init, counts, firstSpans, nextShadowed);
          for (const n of s.names) nextShadowed.add(n);
        } else if (s.kind === 'ExprStmt') {
          collectIdentOccurrences(s.expr, counts, firstSpans, nextShadowed);
        } else if (s.kind === 'ReturnExpr') {
          if (s.value) collectIdentOccurrences(s.value, counts, firstSpans, nextShadowed);
        } else if (s.kind === 'ThrowExpr') {
          collectIdentOccurrences(s.value, counts, firstSpans, nextShadowed);
        }
      }
      collectIdentOccurrences(expr.result, counts, firstSpans, nextShadowed);
      return;
    }
    case 'ReturnExpr':
      if (expr.value) collectIdentOccurrences(expr.value, counts, firstSpans, shadowed);
      return;
    case 'TryExpr':
      collectIdentOccurrences(expr.body, counts, firstSpans, shadowed);
      for (const c of expr.catches) {
        const inner = new Set(shadowed);
        if (c.binder) inner.add(c.binder);
        collectIdentOccurrences(c.body, counts, firstSpans, inner);
      }
      if (expr.finallyBlock) collectIdentOccurrences(expr.finallyBlock, counts, firstSpans, shadowed);
      return;
    case 'ThrowExpr':
      collectIdentOccurrences(expr.value, counts, firstSpans, shadowed);
      return;
  }
}

function collectOpTokenIdents(
  op: OperatorTokenNode,
  counts: Map<string, number>,
  firstSpans: Map<string, SourceSpan>,
  shadowed: ReadonlySet<string>,
): void {
  for (const att of op.attachments) {
    for (const arg of att.args) {
      collectIdentOccurrences(arg.value, counts, firstSpans, shadowed);
    }
  }
}

function collectPatternBinders(pat: Pattern, out: Set<string>): void {
  if (pat.kind === 'BinderOrConstPat') {
    out.add(pat.name);
  } else if (pat.kind === 'DestructPat') {
    for (const sub of pat.subpats) {
      collectPatternBinders(sub, out);
    }
  }
}
