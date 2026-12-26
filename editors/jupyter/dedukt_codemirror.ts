/**
 * CodeMirror 6 `StreamParser` tokenizer for DeduKt (`.dk`) files and Jupyter cells.
 *
 * Designed for direct use with `@codemirror/language`'s `StreamLanguage.define(deduktStreamParser)`
 * and aligned with core Jupyter kernel `language_info` (`mimetype: "text/x-dedukt"`, `file_extension: ".dk"`).
 * Zero external runtime dependencies so it works in browser bundles, JupyterLab extensions, and Node tests.
 */

export interface StringStreamLike {
  readonly string: string;
  pos: number;
  start: number;
  sol(): boolean;
  eol(): boolean;
  peek(): string | undefined;
  next(): string | undefined;
  eat(match: string | RegExp | ((ch: string) => boolean)): string | undefined;
  eatWhile(match: string | RegExp | ((ch: string) => boolean)): boolean;
  eatSpace(): boolean;
  skipToEnd(): void;
  match(pattern: string | RegExp, consume?: boolean, caseInsensitive?: boolean): boolean | RegExpMatchArray | null;
  current(): string;
}

export interface DeduktStreamState {
  /** Whether we are currently inside a column-1 `{ ... }` / `:= { ... }` code context. */
  inCodeContext: boolean;
  /** Brace nesting depth inside the active code context (0 when top-level prose). */
  braceDepth: number;
  /** Nesting depth of `/* ... *\/` block comments. */
  blockCommentDepth: number;
  /** Whether currently inside a `""" ... """` multiline string literal. */
  inMultilineString: boolean;
}

export interface DeduktLanguageInfo {
  readonly name: 'dedukt';
  readonly mimetype: 'text/x-dedukt';
  readonly file_extension: '.dk';
  readonly codemirror_mode: 'dedukt';
  readonly version: '0.9.3';
}

export const deduktLanguageInfo: DeduktLanguageInfo = {
  name: 'dedukt',
  mimetype: 'text/x-dedukt',
  file_extension: '.dk',
  codemirror_mode: 'dedukt',
  version: '0.9.3',
};

export const DEDUKT_KEYWORDS: ReadonlySet<string> = new Set([
  'package', 'using', 'local', 'lazy', 'mut', 'return',
  'if', 'else', 'when', 'while', 'for', 'in', 'is',
  'break', 'continue', 'try', 'catch', 'finally', 'throw',
  'sealed', 'enum', 'out', 'forall', 'exists', 'axiom',
  'quote', 'splice', 'do', 'notation', 'true', 'false',
]);

export const DEDUKT_BUILTIN_TYPES: ReadonlySet<string> = new Set([
  'Any', 'Nothing', 'Unit', 'Bool', 'Char', 'String',
  'Nat', 'Int', 'Int32', 'Int64', 'UInt32', 'UInt64',
  'Rational', 'Real', 'Float32', 'Float64',
  'Tuple', 'List', 'Option', 'Result', 'Throwable',
  'Prop', 'Type', 'Level', 'Expr',
  'Task', 'TaskScope', 'Atomic', 'Mutex', 'Channel',
  'CancellationError', 'ScopeClosedError', 'LockError', 'ChannelClosedError', 'RuntimeError',
  'Sendable', 'Sync', 'EqDec', 'Liftable',
]);

const CONTEXT_OPEN_RE = /^(?:(?:local\s+)?[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*\s*:=\s*)?\{/;
const MULTI_CHAR_OP_RE = /^(?::=|<-|->|::|<:|:>|\?\?|<=|>=|!=|==|&&|\|\|)/;
const SINGLE_OP_RE = /^[+\-*/%!$#^=<>∂∇∑∏∫√∞≈≠≤≥±×÷∘⊗⊕∈∉⊂⊆∪∩∀∃⇒⇔¬∧∨→←↦λ]/;

/** CodeMirror 6 `StreamParser<DeduktStreamState>` implementation for DeduKt. */
export const deduktStreamParser = {
  name: 'dedukt',

  startState(): DeduktStreamState {
    return {
      inCodeContext: false,
      braceDepth: 0,
      blockCommentDepth: 0,
      inMultilineString: false,
    };
  },

  copyState(state: DeduktStreamState): DeduktStreamState {
    return { ...state };
  },

  token(stream: StringStreamLike, state: DeduktStreamState): string | null {
    // 1. Inside multiline `"""..."""` string
    if (state.inMultilineString) {
      while (!stream.eol()) {
        if (stream.match('"""')) {
          state.inMultilineString = false;
          return 'string';
        }
        stream.next();
      }
      return 'string';
    }

    // 2. Inside nested `/* ... */` block comment
    if (state.blockCommentDepth > 0) {
      while (!stream.eol()) {
        if (stream.match('/*')) {
          state.blockCommentDepth++;
        } else if (stream.match('*/')) {
          state.blockCommentDepth--;
          if (state.blockCommentDepth === 0) return 'comment';
        } else {
          stream.next();
        }
      }
      return 'comment';
    }

    // 3. Outside any active `.dk` code context -> check for column-1 `{` or `Name := {`
    if (!state.inCodeContext) {
      if (stream.sol()) {
        const ctxMatch = CONTEXT_OPEN_RE.exec(stream.string.slice(stream.pos));
        if (ctxMatch) {
          state.inCodeContext = true;
          if (stream.match(/^\{/)) {
            state.braceDepth = 1;
            return 'brace';
          }
          // Named context header (`Name := {` or `local Name := {`): braceDepth increments when `{` is reached
          state.braceDepth = 0;
          if (stream.match(/^local\b/)) return 'keyword';
          if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) return 'namespace';
        }
      }
      stream.skipToEnd();
      return 'comment';
    }

    // 4. Inside active code context
    if (stream.sol() && stream.peek() === '}' && state.braceDepth <= 1) {
      stream.next();
      state.inCodeContext = false;
      state.braceDepth = 0;
      return 'brace';
    }

    if (stream.eatSpace()) return null;

    // Comments
    if (stream.match('//')) {
      stream.skipToEnd();
      return 'comment';
    }
    if (stream.match('/*')) {
      state.blockCommentDepth = 1;
      while (!stream.eol()) {
        if (stream.match('/*')) {
          state.blockCommentDepth++;
        } else if (stream.match('*/')) {
          state.blockCommentDepth--;
          if (state.blockCommentDepth === 0) break;
        } else {
          stream.next();
        }
      }
      return 'comment';
    }

    // Multiline `"""` string
    if (stream.match('"""')) {
      state.inMultilineString = true;
      while (!stream.eol()) {
        if (stream.match('"""')) {
          state.inMultilineString = false;
          break;
        }
        stream.next();
      }
      return 'string';
    }

    // Single-line string with `\u{...}` and standard escapes
    if (stream.peek() === '"') {
      stream.next();
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '\\') {
          stream.next();
        } else if (ch === '"') {
          break;
        }
      }
      return 'string';
    }

    // Character literal
    if (stream.match(/^'(?:\\(?:u\{[0-9A-Fa-f]{1,6}\}|[nrt0\\'"])|[^'\\\r\n])'/)) {
      return 'string';
    }

    // Annotations (`@pure`, `@total`, `@eff`, ...)
    if (stream.match(/^@[A-Za-z_][A-Za-z0-9_]*/)) {
      return 'meta';
    }

    // Composite macro symbol (`\alpha`, `\nabla`, ...)
    if (stream.match(/^\\[A-Za-z_][A-Za-z0-9_]*/)) {
      return 'atom';
    }

    // Braced scripts (`_{`, `^{`)
    if (stream.match(/^[_^]\{/)) {
      state.braceDepth++;
      return 'operator';
    }

    // Braces tracking
    if (stream.peek() === '{') {
      stream.next();
      state.braceDepth++;
      return 'brace';
    }
    if (stream.peek() === '}') {
      stream.next();
      state.braceDepth = Math.max(0, state.braceDepth - 1);
      if (state.braceDepth === 0) {
        state.inCodeContext = false;
      }
      return 'brace';
    }

    // Circumfix delimiters (`|`, `‖`, `⟨`, `⟩`) and sequential backtick (`` ` ``)
    if (stream.match(/^[‖⟨⟩|]/)) return 'bracket';
    if (stream.eat('`')) return 'operator';

    // Numeric literals (Hex, Oct, Bin, Float/Exact decimal, Int)
    if (
      stream.match(/^0[xX][0-9A-Fa-f](?:_?[0-9A-Fa-f])*(?:[uU](?:32|64)?|[iI](?:32|64))?/) ||
      stream.match(/^0[oO][0-7](?:_?[0-7])*(?:[uU](?:32|64)?|[iI](?:32|64))?/) ||
      stream.match(/^0[bB][01](?:_?[01])*(?:[uU](?:32|64)?|[iI](?:32|64))?/) ||
      stream.match(/^[0-9](?:_?[0-9])*(?:\.[0-9](?:_?[0-9])*(?:[eE][+-]?[0-9](?:_?[0-9])*)?(?:f32|f64|[fF])?|[eE][+-]?[0-9](?:_?[0-9])*(?:f32|f64|[fF])?|(?:f32|f64|[fF]))/) ||
      stream.match(/^[0-9](?:_?[0-9])*(?:[uU](?:32|64)?|[iI](?:32|64))?/)
    ) {
      return 'number';
    }

    // Multi-char and single-char math operators
    if (stream.match(MULTI_CHAR_OP_RE)) return 'operator';
    if (stream.match(SINGLE_OP_RE)) return 'operator';

    // Identifiers, keywords, booleans, built-in types
    const idMatch = stream.match(/^(?:[A-Za-z]|_[A-Za-z0-9])(?:[A-Za-z0-9]|_[A-Za-z0-9])*/);
    if (idMatch) {
      const word = stream.current();
      if (word === 'true' || word === 'false') return 'bool';
      if (DEDUKT_KEYWORDS.has(word)) return 'keyword';
      if (DEDUKT_BUILTIN_TYPES.has(word)) return 'typeName';
      return 'variableName';
    }

    // Punctuation & delimiters
    if (stream.match(/^[()[\],.;:?]/)) return 'punctuation';

    stream.next();
    return null;
  },
};

/** Minimal `StringStream` implementation for standalone tokenization and unit testing. */
export class SimpleStringStream implements StringStreamLike {
  readonly string: string;
  pos = 0;
  start = 0;

  constructor(line: string) {
    this.string = line;
  }

  sol(): boolean {
    return this.pos === 0;
  }

  eol(): boolean {
    return this.pos >= this.string.length;
  }

  peek(): string | undefined {
    return this.pos < this.string.length ? this.string[this.pos] : undefined;
  }

  next(): string | undefined {
    return this.pos < this.string.length ? this.string[this.pos++] : undefined;
  }

  eat(match: string | RegExp | ((ch: string) => boolean)): string | undefined {
    const ch = this.peek();
    if (ch === undefined) return undefined;
    const ok =
      typeof match === 'string'
        ? ch === match
        : match instanceof RegExp
          ? match.test(ch)
          : match(ch);
    if (ok) {
      this.pos++;
      return ch;
    }
    return undefined;
  }

  eatWhile(match: string | RegExp | ((ch: string) => boolean)): boolean {
    const before = this.pos;
    while (this.eat(match) !== undefined) {
      // advance
    }
    return this.pos > before;
  }

  eatSpace(): boolean {
    return this.eatWhile(/\s/);
  }

  skipToEnd(): void {
    this.pos = this.string.length;
  }

  match(pattern: string | RegExp, consume = true, caseInsensitive = false): boolean | RegExpMatchArray | null {
    if (typeof pattern === 'string') {
      const slice = this.string.slice(this.pos, this.pos + pattern.length);
      const eq = caseInsensitive
        ? slice.toLowerCase() === pattern.toLowerCase()
        : slice === pattern;
      if (eq) {
        if (consume) this.pos += pattern.length;
        return true;
      }
      return false;
    }
    const m = pattern.exec(this.string.slice(this.pos));
    if (m && m.index === 0) {
      if (consume) this.pos += m[0].length;
      return m;
    }
    return null;
  }

  current(): string {
    return this.string.slice(this.start, this.pos);
  }
}

/** Tokenizes a multi-line `.dk` snippet using `deduktStreamParser` (useful for verification and Jupyter tooling). */
export function tokenizeDedukt(
  source: string,
): { readonly line: number; readonly text: string; readonly token: string | null }[] {
  const state = deduktStreamParser.startState();
  const lines = source.split(/\r?\n/);
  const result: { readonly line: number; readonly text: string; readonly token: string | null }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const stream = new SimpleStringStream(lines[i]);
    while (!stream.eol()) {
      stream.start = stream.pos;
      const tok = deduktStreamParser.token(stream, state);
      const text = stream.current();
      if (text.length > 0) {
        result.push({ line: i + 1, text, token: tok });
      }
    }
  }
  return result;
}
