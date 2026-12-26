import type { Expr, SourceSpan, TypeExpr } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { CORE_OPERATOR_SPECS } from './index.ts';
import type { Fixity } from './Fixity.ts';
import type { PrecedenceNode } from './PrecedenceNode.ts';
import type { NotationInfo } from './NotationInfo.ts';
import type { NotationDetail } from './NotationDetail.ts';
import type { NotationEntry } from './NotationEntry.ts';
import { PrecedenceDag } from './PrecedenceDag.ts';
import { ScopedNotationPool } from './ScopedNotationPool.ts';

// ============================================================================
// Core Built-in Precedences & Notation Pool (Ch. 19.4, [PATL-ACT-001])
// ============================================================================

export const SYNTHETIC_SPAN: SourceSpan = {
  file: '<core>',
  line: 0,
  col: 0,
  endLine: 0,
  endCol: 0,
};

const CORE_PRECEDENCE_BY_LEVEL: Readonly<Record<number, { id: string; name: string }>> = {
  7: { id: 'Core.Unary', name: 'Core.Unary' },
  6: { id: 'Core.Mul', name: 'Core.Mul' },
  5: { id: 'Core.Add', name: 'Core.Add' },
  4: { id: 'Core.Cmp', name: 'Core.Cmp' },
  3: { id: 'Core.Eq', name: 'Core.Eq' },
  2: { id: 'Core.And', name: 'Core.And' },
  1: { id: 'Core.Or', name: 'Core.Or' },
};

export const CORE_PRECEDENCE_NODES: readonly PrecedenceNode[] = [
  { id: 'Core.Unary', name: 'Core.Unary', higher: ['Core.Mul'], lower: [], span: SYNTHETIC_SPAN },
  { id: 'Core.Mul', name: 'Core.Mul', higher: ['Core.Add'], lower: [], span: SYNTHETIC_SPAN },
  { id: 'Core.Add', name: 'Core.Add', higher: ['Core.Cmp'], lower: [], span: SYNTHETIC_SPAN },
  { id: 'Core.Cmp', name: 'Core.Cmp', higher: ['Core.Eq'], lower: [], span: SYNTHETIC_SPAN },
  { id: 'Core.Eq', name: 'Core.Eq', higher: ['Core.And'], lower: [], span: SYNTHETIC_SPAN },
  { id: 'Core.And', name: 'Core.And', higher: ['Core.Or'], lower: [], span: SYNTHETIC_SPAN },
  { id: 'Core.Or', name: 'Core.Or', higher: [], lower: [], span: SYNTHETIC_SPAN },
];

let nextEntryUid = 1;

export function nextNotationEntryId(prefix = 'not'): string {
  return `${prefix}#${nextEntryUid++}`;
}

/** Create the always-active Core built-in notation pool (Ch. 19.4, `[PATL-ACT-001]`). */
export function createCoreNotationPool(): ScopedNotationPool {
  const pool = new ScopedNotationPool('core', { name: 'Core' }, null);
  for (const prec of CORE_PRECEDENCE_NODES) {
    pool.addPrecedence(prec);
  }
  for (let i = 0; i < CORE_OPERATOR_SPECS.length; i++) {
    const spec = CORE_OPERATOR_SPECS[i];
    const prec = CORE_PRECEDENCE_BY_LEVEL[spec.precedence];
    const span: SourceSpan = {
      file: '<core>',
      line: 1,
      col: i + 1,
      endLine: 1,
      endCol: i + 1 + spec.symbol.length,
    };
    pool.addEntry({
      kind: 'OperatorNotation',
      id: `core:${spec.fixity}:${spec.symbol}`,
      symbol: spec.symbol,
      fixity: spec.fixity,
      precedenceId: prec.id,
      target: { name: spec.canonicalName },
      origin: { name: 'Core' },
      isLocal: false,
      isCore: true,
      parameterTypes:
        spec.fixity === 'Prefix'
          ? [{ name: 'Core.Operand' }]
          : [{ name: 'Core.Operand' }, { name: 'Core.Operand' }],
      resultType: { name: 'Core.Result' },
      constraints: [],
      span,
    });
  }
  return pool;
}

// ============================================================================
// Internal Helpers
// ============================================================================

export function toNotationInfo(entry: NotationEntry): NotationInfo {
  return {
    symbol: entry.symbol,
    fixity: entry.fixity,
    precedence: entry.precedenceId ?? 'Pattern',
    target: entry.target,
    origin: entry.origin,
  };
}

export function toNotationDetail(
  entry: NotationEntry,
  dag: PrecedenceDag,
): NotationDetail {
  const info = toNotationInfo(entry);
  const tighterThan = entry.precedenceId ? dag.tighterThan(entry.precedenceId) : [];
  const looserThan = entry.precedenceId ? dag.looserThan(entry.precedenceId) : [];
  return {
    info,
    tighterThan,
    looserThan,
    parameterTypes: entry.parameterTypes,
    resultType: entry.resultType,
    constraints: entry.constraints,
  };
}

export function compareBySourcePosition(a: NotationEntry, b: NotationEntry): number {
  const fileA = a.span.file ?? '';
  const fileB = b.span.file ?? '';
  if (fileA !== fileB) return fileA < fileB ? -1 : 1;
  if (a.span.line !== b.span.line) return a.span.line - b.span.line;
  if (a.span.col !== b.span.col) return a.span.col - b.span.col;
  if (a.span.endLine !== b.span.endLine) return a.span.endLine - b.span.endLine;
  if (a.span.endCol !== b.span.endCol) return a.span.endCol - b.span.endCol;
  if (a.target.name !== b.target.name) return a.target.name < b.target.name ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** `[NOT-EQ-001]`: Reject any user notation attempting to bind `=` (`E5003`). */
export function assertNotRebindingEquals(entry: NotationEntry): void {
  if (entry.symbol === '=') {
    throw new DeduktDiagnosticError(
      'E5003',
      entry.span,
      "cannot bind reserved propositional equality token '=' in a user notation",
    );
  }
  if (entry.kind === 'PatternNotation' && entry.decl.pattern.kind === 'SurfaceOpChain') {
    for (const seg of entry.decl.pattern.segments) {
      for (const op of [...seg.leadingOps, ...seg.trailingOps]) {
        if (op.text === '=') {
          throw new DeduktDiagnosticError(
            'E5003',
            op.span,
            "cannot bind reserved propositional equality token '=' in a user notation",
          );
        }
      }
      for (const sep of seg.separators) {
        if (sep.kind === 'OpSep') {
          for (const op of sep.operators) {
            if (op.text === '=') {
              throw new DeduktDiagnosticError(
                'E5003',
                op.span,
                "cannot bind reserved propositional equality token '=' in a user notation",
              );
            }
          }
        }
      }
    }
  }
}

export function classifyPatternNotation(pattern: Expr): { symbol: string; fixity: Fixity } {
  switch (pattern.kind) {
    case 'CircumfixExpr':
      if (pattern.delimiter === 'Bar') return { symbol: '|_|', fixity: 'Circumfix' };
      if (pattern.delimiter === 'Norm') return { symbol: '\u2016_\u2016', fixity: 'Circumfix' };
      return { symbol: '\u27E8_\u27E9', fixity: 'Circumfix' };
    case 'SubscriptExpr':
      return { symbol: '_{}', fixity: 'Subscript' };
    case 'SuperscriptExpr':
      return { symbol: '^{}', fixity: 'Superscript' };
    case 'JuxtaChain':
      return { symbol: 'juxta', fixity: 'Juxtapose' };
    case 'SurfaceOpChain': {
      const seg = pattern.segments[0];
      if (seg.separators.length > 0) {
        const firstSep = seg.separators[0];
        if (firstSep.kind === 'OpSep' && firstSep.operators.length > 0) {
          return { symbol: firstSep.operators[0].text, fixity: 'InfixNonAssoc' };
        }
        if (firstSep.kind === 'IsSep') return { symbol: 'is', fixity: 'InfixNonAssoc' };
        if (firstSep.kind === 'InSep') return { symbol: 'in', fixity: 'InfixNonAssoc' };
      }
      if (seg.leadingOps.length > 0) {
        return { symbol: seg.leadingOps[0].text, fixity: 'Prefix' };
      }
      if (seg.trailingOps.length > 0) {
        return { symbol: seg.trailingOps[0].text, fixity: 'Postfix' };
      }
      return { symbol: '<pattern>', fixity: 'Prefix' };
    }
    case 'Ident':
      return { symbol: pattern.name, fixity: 'Prefix' };
    case 'MacroSymExpr':
      return { symbol: pattern.name, fixity: 'Prefix' };
    default:
      return { symbol: pattern.kind, fixity: 'Prefix' };
  }
}

export function extractTargetName(target: Expr): string {
  switch (target.kind) {
    case 'Ident':
      return target.name;
    case 'CallExpr':
      return extractTargetName(target.callee);
    case 'MemberAccess':
      return `${extractTargetName(target.receiver)}.${target.member}`;
    default:
      return `<${target.kind}>`;
  }
}

export function formatTypeExpr(ty: TypeExpr): string {
  switch (ty.kind) {
    case 'NamedType':
      if (ty.typeArgs.length === 0) return ty.name.join('.');
      return `${ty.name.join('.')}<${ty.typeArgs.map((a) => formatTypeExpr(a.type)).join(', ')}>`;
    case 'UnitType':
      return '()';
    case 'ProductType':
      return ty.fields.map(formatTypeExpr).join(' . ');
    case 'SumType':
      return ty.variants.map(formatTypeExpr).join(' + ');
    case 'FunctionType': {
      const ps = ty.params
        .map((p) => (p.name ? `${p.name} : ${formatTypeExpr(p.type)}` : formatTypeExpr(p.type)))
        .join(', ');
      return `(${ps}) -> ${formatTypeExpr(ty.returnType)}`;
    }
  }
}
