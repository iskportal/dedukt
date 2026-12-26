import type { Expr } from '../ast/index.ts';
import type { Value } from '../runtime/index.ts';

const GREEK_AND_MATH_SYMBOLS: Readonly<Record<string, string>> = {
  alpha: '\\alpha',
  beta: '\\beta',
  gamma: '\\gamma',
  delta: '\\delta',
  epsilon: '\\varepsilon',
  zeta: '\\zeta',
  eta: '\\eta',
  theta: '\\theta',
  iota: '\\iota',
  kappa: '\\kappa',
  lambda: '\\lambda',
  mu: '\\mu',
  nu: '\\nu',
  xi: '\\xi',
  pi: '\\pi',
  rho: '\\rho',
  sigma: '\\sigma',
  tau: '\\tau',
  upsilon: '\\upsilon',
  phi: '\\varphi',
  chi: '\\chi',
  psi: '\\psi',
  omega: '\\omega',
  Gamma: '\\Gamma',
  Delta: '\\Delta',
  Theta: '\\Theta',
  Lambda: '\\Lambda',
  Xi: '\\Xi',
  Pi: '\\Pi',
  Sigma: '\\Sigma',
  Upsilon: '\\Upsilon',
  Phi: '\\Phi',
  Psi: '\\Psi',
  Omega: '\\Omega',
  hbar: '\\hbar',
  infty: '\\infty',
  partial: '\\partial',
  nabla: '\\nabla',
  'α': '\\alpha',
  'β': '\\beta',
  'γ': '\\gamma',
  'δ': '\\delta',
  'ε': '\\varepsilon',
  'θ': '\\theta',
  'λ': '\\lambda',
  'μ': '\\mu',
  'ν': '\\nu',
  'π': '\\pi',
  'ρ': '\\rho',
  'σ': '\\sigma',
  'τ': '\\tau',
  'φ': '\\varphi',
  'ψ': '\\psi',
  'ω': '\\omega',
  'Γ': '\\Gamma',
  'Δ': '\\Delta',
  'Θ': '\\Theta',
  'Λ': '\\Lambda',
  'Π': '\\Pi',
  'Σ': '\\Sigma',
  'Φ': '\\Phi',
  'Ψ': '\\Psi',
  'Ω': '\\Omega',
  '∂': '\\partial',
  '∇': '\\nabla',
  '∞': '\\infty',
};

const BINARY_OP_LATEX: Readonly<Record<string, string>> = {
  '+': '+',
  '-': '-',
  '*': '\\cdot',
  '%': '\\bmod',
  '<': '<',
  '<=': '\\le',
  '>': '>',
  '>=': '\\ge',
  '==': '=',
  '!=': '\\neq',
  '&&': '\\land',
  '||': '\\lor',
  '⊕': '\\oplus',
  '⊗': '\\otimes',
  '×': '\\times',
  '⋅': '\\cdot',
  '≤': '\\le',
  '≥': '\\ge',
  '≠': '\\neq',
};

/**
 * Formats DeduKt runtime `Value`s and symbolic AST `Expr`s (`Expr<T>`)
 * into clean LaTeX math strings for interactive notebooks, LSP hover, and `.dk` → `.tex` rendering.
 */
export class LatexFormatter {
  /** Formats either a runtime `Value` or a canonical/surface AST `Expr`. */
  format(input: Value | Expr): string {
    if (this.isRuntimeValue(input)) {
      return this.formatValue(input);
    }
    return this.formatExpr(input);
  }

  /** Renders a runtime `Value` into LaTeX math. */
  formatValue(v: Value): string {
    switch (v.kind) {
      case 'IntVal':
        return v.value.toString();

      case 'ExactVal': {
        if (v.den === 1n) return v.num.toString();
        if (v.num < 0n) {
          return `-\\frac{${(-v.num).toString()}}{${v.den.toString()}}`;
        }
        return `\\frac{${v.num.toString()}}{${v.den.toString()}}`;
      }

      case 'FloatVal':
        return this.formatFloat(v.value);

      case 'BoolVal':
        return v.value ? '\\mathrm{true}' : '\\mathrm{false}';

      case 'CharVal':
        return `\\text{\\texttt{'${this.escapeText(String.fromCodePoint(v.scalar))}'}}`;

      case 'StringVal':
        return `\\text{${this.escapeText(v.value)}}`;

      case 'UnitVal':
        return '()';

      case 'TupleVal':
        return `\\left(${v.elements.map((e) => this.formatValue(e)).join(', ')}\\right)`;

      case 'ListVal':
        return `\\left[${v.elements.map((e) => this.formatValue(e)).join(', ')}\\right]`;

      case 'OptionVal':
        return v.isSome && v.value !== null
          ? `\\mathrm{Some}\\left(${this.formatValue(v.value)}\\right)`
          : '\\mathrm{None}';

      case 'CtxVal': {
        const fields: string[] = [];
        for (const [k, binding] of v.fields) {
          if (binding.kind === 'Val') {
            fields.push(`${this.formatIdent(k)} = ${this.formatValue(binding.value)}`);
          } else {
            fields.push(`${this.formatIdent(k)} = \\text{mut}`);
          }
        }
        return `\\mathrm{${this.escapeText(v.name)}}\\left\\{${fields.join(', ')}\\right\\}`;
      }

      case 'ExprVal':
        return this.formatExpr(v.node);

      case 'ErrorVal':
        return `\\mathrm{${this.escapeText(v.errorType)}}\\left(\\text{${this.escapeText(v.message)}}\\right)`;

      case 'ClosVal':
        return '\\langle\\text{closure}\\rangle';

      case 'CtorVal':
        return `\\mathrm{${this.escapeText(v.decl.name)}}`;

      case 'BuiltinFnVal':
        return `\\mathrm{${this.escapeText(v.name)}}`;

      case 'TaskScopeVal':
        return `\\langle\\mathrm{TaskScope}\\rangle`;

      case 'TaskVal':
        return `\\langle\\mathrm{Task}\\rangle`;

      case 'AtomicVal':
        return `\\mathrm{Atomic}\\left(${this.formatValue(v.atomic.load())}\\right)`;

      case 'MutexVal':
        return `\\mathrm{Mutex}\\left(${v.mutex.isLocked ? '\\text{locked}' : '\\text{free}'}\\right)`;

      case 'ChannelVal':
        return `\\mathrm{Channel}\\left(${Number.isFinite(v.channel.capacity) ? String(v.channel.capacity) : '\\infty'}\\right)`;

      case 'BoundMethodVal':
        return `\\mathrm{${this.escapeText(v.method)}}`;
    }
  }

  /** Renders an AST `Expr` (including `quote { ... }`, scripts, circumfix, and math operators) into LaTeX math. */
  formatExpr(node: Expr): string {
    switch (node.kind) {
      case 'IntLit':
        return node.value.toString();

      case 'FloatLit':
        return node.exactDecimalLexeme ?? this.formatFloat(node.value);

      case 'BoolLit':
        return node.value ? '\\mathrm{true}' : '\\mathrm{false}';

      case 'CharLit':
        return `\\text{\\texttt{'${this.escapeText(String.fromCodePoint(node.scalar))}'}}`;

      case 'StringLit':
        return `\\text{${this.escapeText(node.value)}}`;

      case 'UnitLit':
        return '()';

      case 'Ident':
        return this.formatIdent(node.name);

      case 'TupleExpr':
        return `\\left(${node.elements.map((e) => this.formatExpr(e)).join(', ')}\\right)`;

      case 'SubscriptExpr': {
        const base = this.formatExpr(node.base);
        const sub = node.args.map((a) => this.formatExpr(a.value)).join(', ');
        return `{${base}}_{${sub}}`;
      }

      case 'SuperscriptExpr': {
        const base = this.formatExpr(node.base);
        const sup = node.args.map((a) => this.formatExpr(a.value)).join(', ');
        return `{${base}}^{${sup}}`;
      }

      case 'CircumfixExpr': {
        const inner = node.args.map((a) => this.formatExpr(a)).join(', ');
        if (node.delimiter === 'Bar') return `\\left|${inner}\\right|`;
        if (node.delimiter === 'Norm') return `\\left\\|${inner}\\right\\|`;
        return `\\left\\langle ${inner}\\right\\rangle`;
      }

      case 'CallExpr': {
        if (node.callee.kind === 'Ident') {
          const op = node.callee.name;
          if (op === 'unary-' && node.args.length === 1) {
            return `-${this.formatExpr(node.args[0].value)}`;
          }
          if (op === '!' && node.args.length === 1) {
            return `\\neg ${this.formatExpr(node.args[0].value)}`;
          }
          if (op === '/' && node.args.length === 2) {
            return `\\frac{${this.formatExpr(node.args[0].value)}}{${this.formatExpr(node.args[1].value)}}`;
          }
          if (op in BINARY_OP_LATEX && node.args.length === 2) {
            const lhs = this.formatExpr(node.args[0].value);
            const rhs = this.formatExpr(node.args[1].value);
            return `${lhs} ${BINARY_OP_LATEX[op]} ${rhs}`;
          }
        }
        const callee = this.formatExpr(node.callee);
        const args = node.args
          .map((a) =>
            a.kind === 'NamedArg'
              ? `${this.formatIdent(a.name)} = ${this.formatExpr(a.value)}`
              : this.formatExpr(a.value),
          )
          .join(', ');
        return `${callee}\\left(${args}\\right)`;
      }

      case 'MemberAccess':
        return `${this.formatExpr(node.receiver)}.${this.formatIdent(node.member)}`;

      case 'IndexExpr': {
        const recv = this.formatExpr(node.receiver);
        const idx = node.indices.map((i) => this.formatExpr(i)).join(', ');
        return `${recv}\\left[${idx}\\right]`;
      }

      case 'QuoteExpr':
        return this.formatExpr(node.inner);

      case 'SpliceExpr':
        return `\\text{splice}\\left(${this.formatExpr(node.metaExpr)}\\right)`;

      case 'LambdaExpr': {
        const params = node.params.map((p) => (p.name ? this.formatIdent(p.name) : '\\_')).join(', ');
        return `\\left(${params}\\right) \\mapsto ${this.formatExpr(node.body)}`;
      }

      case 'BlockExpr':
        return this.formatExpr(node.result);

      case 'IfExpr':
        return `\\begin{cases} ${this.formatExpr(node.thenBranch)} & \\text{if } ${this.formatExpr(node.cond)} \\\\ ${this.formatExpr(node.elseBranch)} & \\text{otherwise} \\end{cases}`;

      case 'SurfaceOpChain': {
        const segParts: string[] = [];
        for (const seg of node.segments) {
          const parts: string[] = [];
          for (const op of seg.leadingOps) {
            parts.push(BINARY_OP_LATEX[op.text] ?? GREEK_AND_MATH_SYMBOLS[op.text] ?? this.escapeText(op.text));
          }
          for (let i = 0; i < seg.operands.length; i++) {
            if (i > 0 && seg.separators[i - 1]) {
              const sep = seg.separators[i - 1];
              if (sep.kind === 'OpSep') {
                for (const op of sep.operators) {
                  parts.push(BINARY_OP_LATEX[op.text] ?? GREEK_AND_MATH_SYMBOLS[op.text] ?? this.escapeText(op.text));
                }
              } else if (sep.kind === 'InSep') {
                parts.push('\\in');
              }
            }
            parts.push(this.formatExpr(seg.operands[i]));
          }
          for (const op of seg.trailingOps) {
            parts.push(BINARY_OP_LATEX[op.text] ?? GREEK_AND_MATH_SYMBOLS[op.text] ?? this.escapeText(op.text));
          }
          segParts.push(parts.join(' '));
        }
        return segParts.join(' ');
      }

      case 'JuxtaChain':
        return node.factors.map((f) => this.formatExpr(f)).join(' ');

      case 'MacroSymExpr':
        return GREEK_AND_MATH_SYMBOLS[node.name] ?? `\\mathrm{${this.escapeText(node.name)}}`;

      default:
        return `\\mathrm{${this.escapeText(node.kind)}}`;
    }
  }

  private formatIdent(name: string): string {
    if (name in GREEK_AND_MATH_SYMBOLS) {
      return GREEK_AND_MATH_SYMBOLS[name];
    }
    if (name.length === 1) return name;
    return `\\mathrm{${this.escapeText(name)}}`;
  }

  private formatFloat(n: number): string {
    if (Number.isNaN(n)) return '\\mathrm{NaN}';
    if (!Number.isFinite(n)) return n < 0 ? '-\\infty' : '\\infty';
    const str = String(n);
    const expMatch = str.match(/^(-?\d+(?:\.\d+)?)[eE]([+-]?\d+)$/);
    if (expMatch) {
      const exp = expMatch[2].replace(/^\+/, '');
      return `${expMatch[1]} \\times 10^{${exp}}`;
    }
    return str;
  }

  private escapeText(s: string): string {
    return s
      .replace(/\\/g, '\\textbackslash{}')
      .replace(/([%$#&_{}])/g, '\\$1')
      .replace(/\^/g, '\\textasciicircum{}')
      .replace(/~/g, '\\textasciitilde{}');
  }

  private isRuntimeValue(input: Value | Expr): input is Value {
    switch (input.kind) {
      case 'IntVal':
      case 'ExactVal':
      case 'FloatVal':
      case 'BoolVal':
      case 'CharVal':
      case 'StringVal':
      case 'UnitVal':
      case 'TupleVal':
      case 'ListVal':
      case 'ClosVal':
      case 'CtxVal':
      case 'CtorVal':
      case 'BuiltinFnVal':
      case 'ExprVal':
      case 'ErrorVal':
      case 'OptionVal':
      case 'TaskScopeVal':
      case 'TaskVal':
      case 'AtomicVal':
      case 'MutexVal':
      case 'ChannelVal':
      case 'BoundMethodVal':
        return true;
      default:
        return false;
    }
  }
}
