import type { CallArg, Expr, NotationDecl, SourceSpan } from '../ast/index.ts';
import type { NotationDetail, NotationInfo } from '../notation/index.ts';
import { instantiateTarget, matchSurfacePattern } from '../notation/index.ts';
import { alphaEqualExpr } from '../notation/index.ts';
import { ConcurrencyError } from '../concurrency/index.ts';
import type { TypedModule } from '../semantics/index.ts';
import type { Value } from './Value.ts';
import type { ExprVal } from './ExprVal.ts';
import type { EnvBinding } from './EnvBinding.ts';
import type { EvalOptions } from './EvalOptions.ts';
import type { EvalResult } from './EvalResult.ts';
import { CoreAbstractMachine } from './CoreAbstractMachine.ts';

export const V_UNIT: Value = { kind: 'UnitVal' };

export function makeErrorVal(
  errorType: string,
  message: string,
  suppressed: readonly Value[] = [],
): Value {
  return { kind: 'ErrorVal', errorType, message, suppressed };
}

export function concurrencyErrorToValue(err: ConcurrencyError): Value {
  return {
    kind: 'ErrorVal',
    errorType: err.errorKind,
    message: err.message,
    suppressed: err.suppressed.map(concurrencyErrorToValue),
  };
}

export function isCancellationErrorVal(val: Value): boolean {
  return val.kind === 'ErrorVal' && val.errorType === 'CancellationError';
}


export function evalCore(
  typed: TypedModule,
  options: EvalOptions = {},
): EvalResult {
  const machine = new CoreAbstractMachine(typed, options);
  return machine.run();
}

// ============================================================================
// Pure Primitive & Exact Rational Arithmetic Helpers
// ============================================================================

export function orderArgsByParamNames(
  params: readonly { readonly name: string | null }[],
  rawArgs: readonly CallArg[],
  evaluated: readonly Value[],
): Value[] {
  const ordered: (Value | undefined)[] = new Array(params.length);
  let posIdx = 0;
  for (let i = 0; i < rawArgs.length; i++) {
    const arg = rawArgs[i];
    if (arg.kind === 'PositionalArg') {
      while (posIdx < ordered.length && ordered[posIdx] !== undefined) posIdx++;
      ordered[posIdx++] = evaluated[i];
    } else {
      const idx = params.findIndex((p) => p.name === arg.name);
      if (idx >= 0) ordered[idx] = evaluated[i];
    }
  }
  return ordered as Value[];
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function makeExact(num: bigint, den: bigint): Value {
  if (den === 0n) throw new Error('ArithmeticError: division by zero');
  const sign = den < 0n ? -1n : 1n;
  const n = sign * num;
  const d = sign * den;
  const g = gcdBig(n, d);
  return { kind: 'ExactVal', num: n / g, den: d / g };
}

export function evalUnaryMinus(v: Value): Value {
  if (v.kind === 'IntVal') return { kind: 'IntVal', value: -v.value };
  if (v.kind === 'FloatVal') return { kind: 'FloatVal', value: -v.value };
  if (v.kind === 'ExactVal') return { kind: 'ExactVal', num: -v.num, den: v.den };
  throw new Error(`TypeError: unary- on ${v.kind}`);
}

export function evalArith(op: '+' | '-' | '*' | '/' | '%', a: Value, b: Value): Value {
  if (a.kind === 'IntVal' && b.kind === 'IntVal') {
    switch (op) {
      case '+': return { kind: 'IntVal', value: a.value + b.value };
      case '-': return { kind: 'IntVal', value: a.value - b.value };
      case '*': return { kind: 'IntVal', value: a.value * b.value };
      case '/':
        if (b.value === 0n) throw new Error('ArithmeticError: division by zero');
        return { kind: 'IntVal', value: a.value / b.value };
      case '%':
        if (b.value === 0n) throw new Error('ArithmeticError: division by zero');
        return { kind: 'IntVal', value: a.value % b.value };
    }
  }
  if (a.kind === 'ExactVal' && b.kind === 'ExactVal') {
    switch (op) {
      case '+': return makeExact(a.num * b.den + b.num * a.den, a.den * b.den);
      case '-': return makeExact(a.num * b.den - b.num * a.den, a.den * b.den);
      case '*': return makeExact(a.num * b.num, a.den * b.den);
      case '/': return makeExact(a.num * b.den, a.den * b.num);
      case '%': throw new Error('ArithmeticError: % unsupported on ExactVal');
    }
  }
  if (a.kind === 'FloatVal' && b.kind === 'FloatVal') {
    switch (op) {
      case '+': return { kind: 'FloatVal', value: a.value + b.value };
      case '-': return { kind: 'FloatVal', value: a.value - b.value };
      case '*': return { kind: 'FloatVal', value: a.value * b.value };
      case '/': return { kind: 'FloatVal', value: a.value / b.value };
      case '%': return { kind: 'FloatVal', value: a.value % b.value };
    }
  }
  throw new Error(`TypeError: ${op} on ${a.kind} and ${b.kind}`);
}

export function evalCmp(op: '<' | '<=' | '>' | '>=', a: Value, b: Value): Value {
  if (a.kind === 'IntVal' && b.kind === 'IntVal') {
    const res =
      op === '<' ? a.value < b.value :
      op === '<=' ? a.value <= b.value :
      op === '>' ? a.value > b.value :
      a.value >= b.value;
    return { kind: 'BoolVal', value: res };
  }
  if (a.kind === 'FloatVal' && b.kind === 'FloatVal') {
    const res =
      op === '<' ? a.value < b.value :
      op === '<=' ? a.value <= b.value :
      op === '>' ? a.value > b.value :
      a.value >= b.value;
    return { kind: 'BoolVal', value: res };
  }
  throw new Error(`TypeError: ${op} on ${a.kind} and ${b.kind}`);
}

export function valuesEqual(a: Value, b: Value): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'IntVal': return a.value === (b as { value: bigint }).value;
    case 'FloatVal': return a.value === (b as { value: number }).value;
    case 'ExactVal': {
      const be = b as { num: bigint; den: bigint };
      return a.num * be.den === be.num * a.den;
    }
    case 'BoolVal': return a.value === (b as { value: boolean }).value;
    case 'CharVal': return a.scalar === (b as { scalar: number }).scalar;
    case 'StringVal': return a.value === (b as { value: string }).value;
    case 'UnitVal': return true;
    case 'TupleVal': {
      const bt = b as { elements: readonly Value[] };
      return a.elements.length === bt.elements.length && a.elements.every((e, i) => valuesEqual(e, bt.elements[i]));
    }
    case 'ListVal': {
      const bl = b as { elements: readonly Value[] };
      return a.elements.length === bl.elements.length && a.elements.every((e, i) => valuesEqual(e, bl.elements[i]));
    }
    case 'ExprVal':
      return alphaEqualExpr(a.node, (b as ExprVal).node);
    case 'OptionVal': {
      const bo = b as { isSome: boolean; value: Value | null };
      if (a.isSome !== bo.isSome) return false;
      if (!a.isSome) return true;
      return a.value !== null && bo.value !== null && valuesEqual(a.value, bo.value);
    }
    case 'ErrorVal': {
      const be = b as { errorType: string; message: string };
      return a.errorType === be.errorType && a.message === be.message;
    }
    default:
      return a === b;
  }
}

export function formatRuntimeValue(v: Value): string {
  switch (v.kind) {
    case 'IntVal': return v.value.toString();
    case 'ExactVal': return v.den === 1n ? v.num.toString() : `${v.num}/${v.den}`;
    case 'FloatVal': return String(v.value);
    case 'BoolVal': return v.value ? 'true' : 'false';
    case 'CharVal': return String.fromCodePoint(v.scalar);
    case 'StringVal': return v.value;
    case 'UnitVal': return '()';
    case 'TupleVal': return `Tuple{${v.elements.map(formatRuntimeValue).join(', ')}}`;
    case 'ListVal': return `{${v.elements.map(formatRuntimeValue).join(', ')}}`;
    case 'CtxVal': return `${v.name}{...}`;
    case 'ClosVal': return '<closure>';
    case 'CtorVal': return `<ctor ${v.decl.name}>`;
    case 'BuiltinFnVal': return `<builtin ${v.name}>`;
    case 'ExprVal': return `quote { ${formatExprNode(v.node)} }`;
    case 'ErrorVal': {
      const sup = v.suppressed.length > 0 ? ` [${v.suppressed.length} suppressed]` : '';
      return `${v.errorType}(${v.message})${sup}`;
    }
    case 'OptionVal': return v.isSome && v.value ? `Some(${formatRuntimeValue(v.value)})` : 'None';
    case 'TaskScopeVal': return `<TaskScope #${v.scope.id}>`;
    case 'TaskVal': return `<Task #${v.task.id}>`;
    case 'AtomicVal': return `<Atomic(${formatRuntimeValue(v.atomic.load())})>`;
    case 'MutexVal': return `<Mutex(${v.mutex.isLocked ? 'locked' : 'free'})>`;
    case 'ChannelVal': return `<Channel(cap=${v.channel.capacity})>`;
    case 'BoundMethodVal': return `<method ${v.method}>`;
  }
}

// ============================================================================
// Milestone M11: Runtime lift(x), op?/op?? Values & Explicit Symbolic Rewrites
// ============================================================================

const LIFT_SPAN: SourceSpan = { file: '<lift>', line: 0, col: 0, endLine: 0, endCol: 0 };

/** O3: Lift a runtime `Liftable` value into an `ExprVal`. */
export function liftRuntimeValue(v: Value): ExprVal {
  return { kind: 'ExprVal', node: valueToExprNode(v) };
}

function valueToExprNode(v: Value): Expr {
  switch (v.kind) {
    case 'IntVal':
      return {
        kind: 'IntLit',
        raw: v.value.toString(),
        value: v.value,
        radix: 10,
        suffix: null,
        span: LIFT_SPAN,
      };
    case 'ExactVal': {
      if (v.den === 1n) {
        return {
          kind: 'IntLit',
          raw: v.num.toString(),
          value: v.num,
          radix: 10,
          suffix: null,
          span: LIFT_SPAN,
        };
      }
      return {
        kind: 'CallExpr',
        callee: { kind: 'Ident', name: '/', span: LIFT_SPAN },
        typeArgs: [],
        args: [
          {
            kind: 'PositionalArg',
            value: { kind: 'IntLit', raw: v.num.toString(), value: v.num, radix: 10, suffix: null, span: LIFT_SPAN },
            span: LIFT_SPAN,
          },
          {
            kind: 'PositionalArg',
            value: { kind: 'IntLit', raw: v.den.toString(), value: v.den, radix: 10, suffix: null, span: LIFT_SPAN },
            span: LIFT_SPAN,
          },
        ],
        span: LIFT_SPAN,
      };
    }
    case 'FloatVal':
      return {
        kind: 'FloatLit',
        raw: String(v.value),
        value: v.value,
        suffix: 'f64',
        exactDecimalLexeme: null,
        span: LIFT_SPAN,
      };
    case 'BoolVal':
      return { kind: 'BoolLit', value: v.value, span: LIFT_SPAN };
    case 'CharVal':
      return {
        kind: 'CharLit',
        raw: `'${String.fromCodePoint(v.scalar)}'`,
        scalar: v.scalar,
        span: LIFT_SPAN,
      };
    case 'StringVal':
      return {
        kind: 'StringLit',
        raw: JSON.stringify(v.value),
        value: v.value,
        multiline: false,
        span: LIFT_SPAN,
      };
    case 'UnitVal':
      return { kind: 'UnitLit', span: LIFT_SPAN };
    case 'TupleVal':
      return {
        kind: 'TupleExpr',
        typeArgs: [],
        elements: v.elements.map(valueToExprNode),
        isEmptyForm: false,
        span: LIFT_SPAN,
      };
    case 'CtxVal': {
      const args: CallArg[] = [];
      for (const [fieldName, binding] of v.fields.entries()) {
        if (binding.kind !== 'Val') {
          throw new Error(`TypeError: cannot lift mutable context field '${fieldName}'`);
        }
        args.push({
          kind: 'NamedArg',
          name: fieldName,
          value: valueToExprNode(binding.value),
          span: LIFT_SPAN,
        });
      }
      return {
        kind: 'CallExpr',
        callee: { kind: 'Ident', name: v.name, span: LIFT_SPAN },
        typeArgs: [],
        args,
        span: LIFT_SPAN,
      };
    }
    default:
      throw new Error(`TypeError: cannot lift non-Liftable runtime value of kind '${v.kind}'`);
  }
}

export function notationInfoToValue(info: NotationInfo): Value {
  const fields = new Map<string, EnvBinding>([
    ['symbol', { kind: 'Val', value: { kind: 'StringVal', value: info.symbol } }],
    ['fixity', { kind: 'Val', value: { kind: 'StringVal', value: info.fixity } }],
    ['precedence', { kind: 'Val', value: { kind: 'StringVal', value: info.precedence } }],
    ['target', { kind: 'Val', value: { kind: 'StringVal', value: info.target.name } }],
    ['origin', { kind: 'Val', value: { kind: 'StringVal', value: info.origin.name } }],
  ]);
  return { kind: 'CtxVal', symKey: 'dedukt.core#NotationInfo', name: 'NotationInfo', fields };
}

export function notationDetailToValue(detail: NotationDetail): Value {
  const strList = (arr: readonly string[]): Value => ({
    kind: 'ListVal',
    elements: arr.map((s) => ({ kind: 'StringVal', value: s })),
  });
  const fields = new Map<string, EnvBinding>([
    ['info', { kind: 'Val', value: notationInfoToValue(detail.info) }],
    ['tighterThan', { kind: 'Val', value: strList(detail.tighterThan) }],
    ['looserThan', { kind: 'Val', value: strList(detail.looserThan) }],
    ['parameterTypes', { kind: 'Val', value: strList(detail.parameterTypes.map((t) => t.name)) }],
    ['resultType', { kind: 'Val', value: { kind: 'StringVal', value: detail.resultType.name } }],
    ['constraints', { kind: 'Val', value: strList(detail.constraints.map((c) => c.name)) }],
  ]);
  return { kind: 'CtxVal', symKey: 'dedukt.core#NotationDetail', name: 'NotationDetail', fields };
}

/**
 * `[PATL-SYM-001..002]` & `[SYM-REWR-001]`:
 * Explicit single-step symbolic rewrite of an `ExprVal` using a `NotationDecl`
 * rule (matching `rule.pattern` and instantiating `rule.target`).
 * Never applied implicitly by the evaluator.
 */
export function applySymbolicRewrite(
  exprVal: ExprVal,
  rule: NotationDecl,
): { readonly matched: boolean; readonly result: ExprVal } {
  const match = matchSurfacePattern(rule, exprVal.node);
  if (!match) {
    return { matched: false, result: exprVal };
  }
  const rewritten = instantiateTarget(
    rule,
    match.bindings,
    match.surfaceOrder,
    exprVal.node.span,
  );
  return { matched: true, result: { kind: 'ExprVal', node: rewritten } };
}

/**
 * `[PATL-SYM-001..002]`: Explicit bottom-up symbolic transformation of an
 * `ExprVal` using a list of `NotationDecl` rewrite rules, bounded by `maxSteps`.
 */
export function applySymbolicRewriteBottomUp(
  exprVal: ExprVal,
  rules: readonly NotationDecl[],
  maxSteps = 1000,
): { readonly result: ExprVal; readonly rewritesApplied: number } {
  let steps = 0;

  const transformNode = (node: Expr): Expr => {
    let cur = transformChildren(node, transformNode);
    for (const rule of rules) {
      if (steps >= maxSteps) break;
      const m = matchSurfacePattern(rule, cur);
      if (m) {
        cur = instantiateTarget(rule, m.bindings, m.surfaceOrder, cur.span);
        steps++;
      }
    }
    return cur;
  };

  return {
    result: { kind: 'ExprVal', node: transformNode(exprVal.node) },
    rewritesApplied: steps,
  };
}

function transformChildren(node: Expr, fn: (e: Expr) => Expr): Expr {
  switch (node.kind) {
    case 'CallExpr':
      return {
        ...node,
        callee: fn(node.callee),
        args: node.args.map((a) => ({ ...a, value: fn(a.value) })),
      };
    case 'TupleExpr':
      return { ...node, elements: node.elements.map(fn) };
    case 'MemberAccess':
      return { ...node, receiver: fn(node.receiver) };
    case 'IndexExpr':
      return { ...node, receiver: fn(node.receiver), indices: node.indices.map(fn) };
    case 'CircumfixExpr':
      return { ...node, args: node.args.map(fn) };
    case 'SubscriptExpr':
    case 'SuperscriptExpr':
      return {
        ...node,
        base: fn(node.base),
        args: node.args.map((a) => ({ ...a, value: fn(a.value) })),
      };
    case 'JuxtaChain':
      return { ...node, factors: node.factors.map(fn) };
    default:
      return node;
  }
}

export function formatExprNode(node: Expr): string {
  switch (node.kind) {
    case 'Ident':
      return node.name;
    case 'IntLit':
      return node.raw;
    case 'FloatLit':
      return node.raw;
    case 'BoolLit':
      return node.value ? 'true' : 'false';
    case 'CharLit':
      return node.raw;
    case 'StringLit':
      return JSON.stringify(node.value);
    case 'UnitLit':
      return '()';
    case 'TupleExpr':
      return `Tuple{${node.elements.map(formatExprNode).join(', ')}}`;
    case 'CallExpr': {
      const args = node.args
        .map((a) =>
          a.kind === 'NamedArg'
            ? `${a.name} := ${formatExprNode(a.value)}`
            : formatExprNode(a.value),
        )
        .join(', ');
      return `${formatExprNode(node.callee)}{${args}}`;
    }
    case 'MemberAccess':
      return `${formatExprNode(node.receiver)}.${node.member}`;
    case 'IndexExpr':
      return `${formatExprNode(node.receiver)}[${node.indices.map(formatExprNode).join(', ')}]`;
    case 'QuoteExpr':
      return `quote { ${formatExprNode(node.inner)} }`;
    case 'SpliceExpr':
      return `splice { ${formatExprNode(node.metaExpr)} }`;
    case 'LambdaExpr':
      return `(${node.params.map((p) => p.name ?? '_').join(', ')}) -> ...`;
    case 'BlockExpr':
      return `{ ${formatExprNode(node.result)} }`;
    case 'IfExpr':
      return `if (${formatExprNode(node.cond)}) { ${formatExprNode(node.thenBranch)} } else { ${formatExprNode(node.elseBranch)} }`;
    default:
      return `<${node.kind}>`;
  }
}
