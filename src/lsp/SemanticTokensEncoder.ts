import { CharStream } from 'antlr4ng';
import type { CheckResult } from '../api/index.ts';
import { DeduKtLexer } from '../generated/DeduKtLexer.ts';
import { scan } from '../frontend/index.ts';
import type { RawSemanticToken } from './RawSemanticToken.ts';

const TOKEN_TYPES = [
  'comment', // 0 — ignored-text prose + // and /* */ comments
  'keyword', // 1 — 31 hard keywords
  'type', // 2 — built-in types, sealed/enum/context types
  'function', // 3 — function defs/calls
  'variable', // 4 — val/mut bindings
  'parameter', // 5 — function/lambda parameters
  'operator', // 6 — operators, macros, circumfix
  'number', // 7 — int/hex/oct/bin/float literals
  'string', // 8 — string/char/multiline literals
  'decorator', // 9 — @pure, @total, @eff annotations
] as const;

const TOKEN_MODIFIERS = [
  'declaration', // bit 0 (1)
  'readonly', // bit 1 (2)
  'documentation', // bit 2 (4) — marks .dk ignored-text prose regions
] as const;

const BUILTIN_TYPES = new Set([
  'Any', 'Nothing', 'Unit', 'Bool', 'Char', 'String',
  'Nat', 'Int', 'Int32', 'Int64', 'UInt32', 'UInt64',
  'Rational', 'Real', 'Float32', 'Float64',
  'Tuple', 'List', 'Option', 'Result', 'Throwable',
  'Prop', 'Type', 'Level', 'Expr',
  'Task', 'TaskScope', 'Atomic', 'Mutex', 'Channel',
  'CancellationError', 'ScopeClosedError', 'LockError', 'ChannelClosedError', 'RuntimeError',
  'Sendable', 'Sync', 'EqDec', 'Liftable', 'NotationInfo', 'NotationDetail',
]);

const HARD_KEYWORDS = new Set([
  'package', 'using', 'local', 'lazy', 'mut', 'return',
  'if', 'else', 'when', 'while', 'for', 'in', 'is',
  'break', 'continue', 'try', 'catch', 'finally', 'throw',
  'sealed', 'enum', 'out', 'forall', 'exists', 'axiom',
  'quote', 'splice', 'do', 'notation', 'true', 'false',
]);

/**
 * Produces LSP 3.17 delta-encoded semantic tokens (`[deltaLine, deltaStart, length, type, modifiers]`)
 * classifying `.dk` ignored-text prose regions as `comment` (`documentation` modifier) and
 * code regions into keywords, types, functions, variables, parameters, operators, literals,
 * comments, and annotations.
 */
export class SemanticTokensEncoder {
  /** Standard LSP `SemanticTokensLegend` advertised during `initialize`. */
  static readonly LEGEND = {
    tokenTypes: [...TOKEN_TYPES],
    tokenModifiers: [...TOKEN_MODIFIERS],
  };

  /** Encodes a `.dk` document and optional `CheckResult` into LSP delta-encoded `data`. */
  encode(source: string, checkResult: CheckResult | null): number[] {
    const lines = source.split(/\r?\n/);
    const scanned = scan(source);
    const ignoredLines = new Set<number>();

    if (checkResult && checkResult.ignoredRanges.length > 0) {
      for (const r of checkResult.ignoredRanges) {
        for (let ln = r.startLine; ln <= r.endLine; ln++) {
          ignoredLines.add(ln);
        }
      }
    } else {
      const codeLines = new Set<number>();
      for (const [start, end] of scanned.regions) {
        for (let ln = start; ln <= end; ln++) codeLines.add(ln);
      }
      for (let ln = 1; ln <= lines.length; ln++) {
        if (!codeLines.has(ln)) ignoredLines.add(ln);
      }
    }

    const raw: RawSemanticToken[] = [];

    // 1. Emit `comment` (+ `documentation` modifier) tokens for all non-empty ignored-text prose lines
    for (let i = 0; i < lines.length; i++) {
      const lineNum1 = i + 1;
      if (ignoredLines.has(lineNum1) && lines[i].length > 0) {
        raw.push({
          line: i,
          startChar: 0,
          length: lines[i].length,
          tokenType: 0, // comment
          tokenModifiers: 4, // documentation
        });
      }
    }

    // Build symbol kind lookup from resolved module (if available)
    const symbolKindsByName = new Map<string, string>();
    if (checkResult?.resolved) {
      for (const entry of checkResult.resolved.symbols.all()) {
        if (entry.span.line >= 1) {
          symbolKindsByName.set(entry.name, entry.kind);
        }
      }
    }

    // 2. Lex code regions via DeduKtLexer (preserving exact 1-based line numbers from scan().code)
    const lexer = new DeduKtLexer(CharStream.fromString(scanned.code));
    lexer.removeErrorListeners();
    const tokens = lexer.getAllTokens();

    let prevWasAt = false;
    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      const text = tok.text ?? '';
      if (text.length === 0) continue;

      const line0 = tok.line - 1;
      if (line0 < 0 || line0 >= lines.length) continue;
      if (ignoredLines.has(tok.line)) continue;

      const col0 = tok.column;

      // Annotations (`@pure`, `@total`, `@eff`)
      if (tok.type === DeduKtLexer.AT) {
        const next = tokens[idx + 1];
        if (next && next.line === tok.line && next.column === col0 + 1 && next.type === DeduKtLexer.IDENT) {
          raw.push({
            line: line0,
            startChar: col0,
            length: 1 + (next.text?.length ?? 0),
            tokenType: 9, // decorator
            tokenModifiers: 0,
          });
          prevWasAt = true;
          continue;
        }
      }
      if (prevWasAt) {
        prevWasAt = false;
        continue;
      }

      // Comments on hidden channel (line & block comments)
      if (tok.type === DeduKtLexer.LINE_COMMENT || tok.type === DeduKtLexer.BLOCK_COMMENT) {
        this.pushMultilineToken(raw, line0, col0, text, 0, 0);
        continue;
      }

      // Skip whitespace / newlines
      if (tok.type === DeduKtLexer.WS) continue;

      // Hard keywords
      if (HARD_KEYWORDS.has(text)) {
        raw.push({ line: line0, startChar: col0, length: text.length, tokenType: 1, tokenModifiers: 0 });
        continue;
      }

      // Numeric literals
      if (
        tok.type === DeduKtLexer.INT_LITERAL ||
        tok.type === DeduKtLexer.FLOAT_LITERAL ||
        tok.type === DeduKtLexer.HEX_LITERAL ||
        tok.type === DeduKtLexer.OCT_LITERAL ||
        tok.type === DeduKtLexer.BIN_LITERAL
      ) {
        raw.push({ line: line0, startChar: col0, length: text.length, tokenType: 7, tokenModifiers: 0 });
        continue;
      }

      // String & char literals
      if (
        tok.type === DeduKtLexer.STRING_LITERAL ||
        tok.type === DeduKtLexer.CHAR_LITERAL ||
        tok.type === DeduKtLexer.MULTILINE_STRING
      ) {
        this.pushMultilineToken(raw, line0, col0, text, 8, 0);
        continue;
      }

      // Operators, macro symbols, circumfix delimiters
      if (
        tok.type === DeduKtLexer.SYMBOL ||
        tok.type === DeduKtLexer.MACRO_SYM ||
        tok.type === DeduKtLexer.WALRUS ||
        tok.type === DeduKtLexer.MUT_ASSIGN ||
        tok.type === DeduKtLexer.ARROW ||
        tok.type === DeduKtLexer.DOUBLE_COLON ||
        tok.type === DeduKtLexer.SUBTYPE ||
        tok.type === DeduKtLexer.SUPERTYPE ||
        tok.type === DeduKtLexer.DOUBLE_QUESTION ||
        tok.type === DeduKtLexer.SUBSCRIPT_OPEN ||
        tok.type === DeduKtLexer.SUPERSCRIPT_OPEN ||
        tok.type === DeduKtLexer.LE ||
        tok.type === DeduKtLexer.GE ||
        tok.type === DeduKtLexer.NEQ ||
        tok.type === DeduKtLexer.EQEQ ||
        tok.type === DeduKtLexer.AND_AND ||
        tok.type === DeduKtLexer.OR_OR ||
        tok.type === DeduKtLexer.EQ ||
        tok.type === DeduKtLexer.AMP ||
        tok.type === DeduKtLexer.PIPE ||
        tok.type === DeduKtLexer.CARET ||
        tok.type === DeduKtLexer.NORM_DELIM ||
        tok.type === DeduKtLexer.LANGLE_BRACK ||
        tok.type === DeduKtLexer.RANGLE_BRACK ||
        tok.type === DeduKtLexer.BACKTICK
      ) {
        raw.push({ line: line0, startChar: col0, length: text.length, tokenType: 6, tokenModifiers: 0 });
        continue;
      }

      // Identifiers -> classify as type, function, parameter, or variable
      if (tok.type === DeduKtLexer.IDENT) {
        const { tokenType, tokenModifiers } = this.classifyIdent(text, symbolKindsByName, tokens, idx);
        raw.push({ line: line0, startChar: col0, length: text.length, tokenType, tokenModifiers });
      }
    }

    // Sort in strict document order and deduplicate any overlapping ranges
    raw.sort((a, b) => a.line - b.line || a.startChar - b.startChar);

    const data: number[] = [];
    let prevLine = 0;
    let prevStart = 0;

    for (const t of raw) {
      if (t.length <= 0) continue;
      if (data.length > 0 && t.line === prevLine && t.startChar < prevStart) continue;
      const deltaLine = t.line - prevLine;
      const deltaStart = deltaLine === 0 ? t.startChar - prevStart : t.startChar;
      if (deltaLine < 0 || deltaStart < 0) continue;
      data.push(deltaLine, deltaStart, t.length, t.tokenType, t.tokenModifiers);
      prevLine = t.line;
      prevStart = t.startChar;
    }

    return data;
  }

  private pushMultilineToken(
    out: RawSemanticToken[],
    startLine: number,
    startCol: number,
    text: string,
    tokenType: number,
    tokenModifiers: number,
  ): void {
    const parts = text.split(/\r?\n/);
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].length === 0) continue;
      out.push({
        line: startLine + i,
        startChar: i === 0 ? startCol : 0,
        length: parts[i].length,
        tokenType,
        tokenModifiers,
      });
    }
  }

  private classifyIdent(
    name: string,
    symbolKinds: ReadonlyMap<string, string>,
    tokens: readonly { type: number; text?: string }[],
    idx: number,
  ): { readonly tokenType: number; readonly tokenModifiers: number } {
    if (BUILTIN_TYPES.has(name)) {
      return { tokenType: 2, tokenModifiers: 0 }; // type
    }

    const kind = symbolKinds.get(name);
    if (kind === 'Sealed' || kind === 'Enum' || kind === 'Context' || kind === 'TypeParam') {
      return { tokenType: 2, tokenModifiers: 0 }; // type
    }
    if (kind === 'Param') {
      return { tokenType: 5, tokenModifiers: 0 }; // parameter
    }
    if (kind === 'Def' || kind === 'Variant' || kind === 'BuiltinFn') {
      return { tokenType: 3, tokenModifiers: 0 }; // function
    }
    if (kind === 'Val') {
      return { tokenType: 4, tokenModifiers: 2 }; // variable + readonly
    }
    if (kind === 'Mut') {
      return { tokenType: 4, tokenModifiers: 0 }; // variable
    }

    const nextNonWs = this.nextSignificantToken(tokens, idx);
    if (nextNonWs && nextNonWs.type === DeduKtLexer.LPAREN) {
      return { tokenType: 3, tokenModifiers: 0 }; // function call/def
    }
    if (/^[A-Z]/.test(name)) {
      return { tokenType: 2, tokenModifiers: 0 }; // PascalCase type/context
    }
    return { tokenType: 4, tokenModifiers: 0 }; // variable
  }

  private nextSignificantToken(
    tokens: readonly { type: number; text?: string }[],
    idx: number,
  ): { type: number; text?: string } | null {
    for (let i = idx + 1; i < tokens.length; i++) {
      const t = tokens[i];
      if (
        t.type !== DeduKtLexer.WS &&
        
        t.type !== DeduKtLexer.LINE_COMMENT &&
        t.type !== DeduKtLexer.BLOCK_COMMENT
      ) {
        return t;
      }
    }
    return null;
  }
}
