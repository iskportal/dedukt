import { BaseErrorListener, CharStream, CommonTokenStream } from 'antlr4ng';
import { DeduKtLexer } from '../generated/DeduKtLexer.ts';
import { DeduKtParser } from '../generated/DeduKtParser.ts';
import type { Expr, ModuleNode, Stmt } from '../ast/index.ts';
import { DeduktDiagnosticError, type DiagnosticCode } from '../diagnostics/index.ts';
import { lex, scan } from '../frontend/index.ts';
import {
  ScopedNotationPool,
  SurfaceElaborator,
  createCoreNotationPool,
  elaborateCore,
} from '../notation/index.ts';
import { formatType, resolveCore, symbolKey, typecheckCore } from '../semantics/index.ts';
import { verifyModuleInKernel } from '../kernel/index.ts';
import { evalCore, formatRuntimeValue } from '../runtime/index.ts';
import type { CellOptions } from './CellOptions.ts';
import type { CellResult } from './CellResult.ts';
import type { EngineDiagnostic } from './EngineDiagnostic.ts';
import { LatexFormatter } from './LatexFormatter.ts';
import type { SessionOptions } from './SessionOptions.ts';

/**
 * Persistent incremental evaluation session across notebook/REPL cells (`M18`).
 * Preserves bindings, functions, `sealed` types, witnesses, and active `notation`
 * declarations across cells, rolling back cleanly if a cell fails compilation,
 * proof verification, or runtime evaluation.
 */
export class DeduktSession {
  private readonly file: string;
  private readonly defaultProof: boolean;
  private readonly defaultComptime: boolean;
  private readonly schedulerSeed?: number;
  private readonly schedulerPolicy?: SessionOptions['schedulerPolicy'];
  private readonly schedulerQuantum?: number;
  private readonly formatter = new LatexFormatter();

  /** Committed cell code bodies (raw statements inside the session's top-level context). */
  private readonly committedCells: string[] = [];
  private committedStdoutCount = 0;

  constructor(options: SessionOptions = {}) {
    this.file = options.file ?? '<session>.dk';
    this.defaultProof = options.proof ?? false;
    this.defaultComptime = options.comptime ?? false;
    this.schedulerSeed = options.schedulerSeed;
    this.schedulerPolicy = options.schedulerPolicy;
    this.schedulerQuantum = options.schedulerQuantum;
  }

  /** Number of cells successfully committed to this session. */
  get cellCount(): number {
    return this.committedCells.length;
  }

  /** Resets all committed bindings, declarations, and notations in this session. */
  reset(): void {
    this.committedCells.length = 0;
    this.committedStdoutCount = 0;
  }

  /**
   * Evaluates `code` in the context of all previously committed cells.
   * On any lexical, syntax, semantic, proof-kernel, or runtime error,
   * returns `{ ok: false, diagnostics, ... }` without mutating session state.
   */
  evalCell(code: string, options: CellOptions = {}): CellResult {
    const proof = options.proof ?? this.defaultProof;
    const comptime = options.comptime ?? this.defaultComptime;
    const cellBody = this.normalizeCellBody(code);

    if (cellBody.trim().length === 0) {
      return {
        ok: true,
        value: { kind: 'UnitVal' },
        formatted: '()',
        latex: '()',
        type: 'Unit',
        stdout: [],
        diagnostics: [],
        warnings: [],
      };
    }

    const candidateCells = [...this.committedCells, cellBody];
    const combinedSrc = `{\n${candidateCells.join('\n')}\n}\n`;

    const scanned = scan(combinedSrc);
    const warnings: EngineDiagnostic[] = scanned.warnings.map((w) => ({
      code: w.code as DiagnosticCode,
      severity: 'warning',
      message: w.message,
      span: { file: this.file, line: w.line, col: 1, endLine: w.line, endCol: 1 },
      file: this.file,
    }));

    if (scanned.unclosed !== null) {
      return this.failCell(
        [
          {
            code: 'E1006',
            severity: 'error',
            message: `unclosed context opened at line ${scanned.unclosed}`,
            span: { file: this.file, line: scanned.unclosed, col: 1, endLine: scanned.unclosed, endCol: 1 },
            file: this.file,
          },
        ],
        warnings,
      );
    }

    const lexRes = lex(scanned.code);
    if (lexRes.errors.length > 0) {
      return this.failCell(
        lexRes.errors.map((c) => ({
          code: c as DiagnosticCode,
          severity: 'error' as const,
          message: `lexical error (${c})`,
          span: { file: this.file, line: 1, col: 1, endLine: 1, endCol: 1 },
          file: this.file,
        })),
        warnings,
      );
    }

    const syntaxDiags: EngineDiagnostic[] = [];
    class Collector extends BaseErrorListener {
      override syntaxError(_r: unknown, _s: unknown, line: number, col: number, msg: string) {
        syntaxDiags.push({
          code: 'E2001',
          severity: 'error',
          message: msg,
          span: { file: '<session>.dk', line, col: col + 1, endLine: line, endCol: col + 2 },
          file: '<session>.dk',
        });
      }
    }
    const lexer = new DeduKtLexer(CharStream.fromString(scanned.code));
    lexer.removeErrorListeners();
    lexer.addErrorListener(new Collector());
    const parser = new DeduKtParser(new CommonTokenStream(lexer));
    parser.removeErrorListeners();
    parser.addErrorListener(new Collector());
    const tree = parser.deduktFile();

    if (syntaxDiags.length > 0) {
      return this.failCell(
        syntaxDiags.map((d) => ({ ...d, file: this.file, span: { ...d.span, file: this.file } })),
        warnings,
      );
    }

    try {
      const rawAst = elaborateCore(tree, { file: this.file, allowSurface: true });
      const ast = this.applySessionNotations(rawAst);
      const resolved = resolveCore(ast, { defaultModuleName: '<session>' });
      const typed = typecheckCore(resolved, {
        profile: proof ? 'proof' : 'core',
        allowCompileTimeInspection: comptime,
      });

      if (proof) {
        verifyModuleInKernel(ast);
      }

      const evalRes = evalCore(typed, {
        schedulerSeed: this.schedulerSeed,
        schedulerPolicy: this.schedulerPolicy,
        schedulerQuantum: this.schedulerQuantum,
      });

      if (evalRes.raised !== null) {
        return this.failCell(
          [
            {
              code: 'RUNTIME',
              severity: 'error',
              message: formatRuntimeValue(evalRes.raised),
              span: { file: this.file, line: 1, col: 1, endLine: 1, endCol: 1 },
              file: this.file,
            },
          ],
          warnings,
        );
      }

      // Compute inferred type for the last statement/declaration introduced by this cell
      const cellType = this.inferLastCellType(ast, resolved, typed);

      // Commit cell atomically now that check + proof + eval succeeded
      this.committedCells.push(cellBody);
      const cellStdout = evalRes.stdout.slice(this.committedStdoutCount);
      this.committedStdoutCount = evalRes.stdout.length;

      const val = evalRes.value ?? { kind: 'UnitVal' as const };
      return {
        ok: true,
        value: val,
        formatted: formatRuntimeValue(val),
        latex: this.formatter.formatValue(val),
        type: cellType,
        stdout: cellStdout,
        diagnostics: [],
        warnings,
      };
    } catch (err) {
      if (err instanceof DeduktDiagnosticError) {
        const span = err.diagnostic.span;
        return this.failCell(
          [
            {
              code: err.diagnostic.code,
              severity: err.diagnostic.severity,
              message: err.diagnostic.message,
              span,
              file: span.file ?? this.file,
            },
          ],
          warnings,
        );
      }
      const msg = err instanceof Error ? err.message : String(err);
      const code = err instanceof Error && err.name === 'UnsupportedNodeError' ? 'UNSUP' : 'INTERNAL';
      return this.failCell(
        [
          {
            code,
            severity: 'error',
            message: msg,
            span: { file: this.file, line: 1, col: 1, endLine: 1, endCol: 1 },
            file: this.file,
          },
        ],
        warnings,
      );
    }
  }

  private normalizeCellBody(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      return trimmed.slice(1, -1).trim();
    }
    return trimmed;
  }

  private applySessionNotations(ast: ModuleNode): ModuleNode {
    const pool = new ScopedNotationPool('module', { name: '<session>' }, createCoreNotationPool());
    let hasTop = false;
    for (const n of ast.decls) {
      if (n.kind === 'NotationDecl') {
        pool.addNotationDecl(n);
        hasTop = true;
      }
    }
    if (!hasTop && ast.script.length === 0) return ast;
    return new SurfaceElaborator(pool, {}).elaborateModule(ast);
  }

  private inferLastCellType(
    ast: ModuleNode,
    resolved: ReturnType<typeof resolveCore>,
    typed: ReturnType<typeof typecheckCore>,
  ): string {
    // Check last script statement first (most cells end with an ExprStmt or ValBind)
    if (ast.script.length > 0) {
      const lastStmt: Stmt = ast.script[ast.script.length - 1];
      if (lastStmt.kind === 'ExprStmt') {
        const t = typed.exprTypes.get(lastStmt.expr as Expr);
        if (t) return formatType(t);
      } else if (lastStmt.kind === 'ValBind' || lastStmt.kind === 'MutBind') {
        const sym = resolved.declSymbols.get(lastStmt);
        if (sym) {
          const t = typed.symbolTypes.get(symbolKey(sym));
          if (t) return formatType(t);
        }
      }
    }
    if (ast.decls.length > 0) {
      const lastDecl = ast.decls[ast.decls.length - 1];
      const sym = resolved.declSymbols.get(lastDecl);
      if (sym) {
        const t = typed.symbolTypes.get(symbolKey(sym));
        if (t) return formatType(t);
      }
    }
    return 'Unit';
  }

  private failCell(
    diagnostics: readonly EngineDiagnostic[],
    warnings: readonly EngineDiagnostic[],
  ): CellResult {
    return {
      ok: false,
      value: null,
      formatted: null,
      latex: null,
      type: null,
      stdout: [],
      diagnostics,
      warnings,
    };
  }
}
