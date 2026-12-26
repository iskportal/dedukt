import { readFileSync } from 'node:fs';
import { BaseErrorListener, CharStream, CommonTokenStream } from 'antlr4ng';
import { DeduKtLexer } from '../generated/DeduKtLexer.ts';
import { DeduKtParser } from '../generated/DeduKtParser.ts';
import type { Decl, Expr, ModuleNode, Stmt, TypeExpr } from '../ast/index.ts';
import {
  DeduktDiagnosticError,
  type DiagnosticCode,
  type SourceSpan,
} from '../diagnostics/index.ts';
import { lex, scan } from '../frontend/index.ts';
import {
  ScopedNotationPool,
  SurfaceElaborator,
  createCoreNotationPool,
  elaborateCore,
  type NotationInfo,
} from '../notation/index.ts';
import {
  formatType,
  resolveCore,
  symbolKey,
  typecheckCore,
  type ResolvedModule,
  type SymbolEntry,
  type Type,
  type TypedModule,
} from '../semantics/index.ts';
import { verifyModuleInKernel } from '../kernel/index.ts';
import { ModuleLoader } from '../loader/index.ts';
import type { Value } from '../runtime/index.ts';
import type { CheckOptions } from './CheckOptions.ts';
import type { CheckResult } from './CheckResult.ts';
import { DeduktSession } from './DeduktSession.ts';
import type { EngineDiagnostic } from './EngineDiagnostic.ts';
import type { InspectInfo } from './InspectInfo.ts';
import { LatexFormatter } from './LatexFormatter.ts';
import type { LineRange } from './LineRange.ts';
import type { SessionOptions } from './SessionOptions.ts';
import type { TexRenderOptions } from './TexRenderOptions.ts';
import type { TexRenderResult } from './TexRenderResult.ts';
import { TexRenderer } from './TexRenderer.ts';

/**
 * Unified Shared Engine API facade (`M18`) backing LSP (M19), Interactive
 * Jupyter/REPL kernels (M20), CLI `render`, and future Obsidian tooling.
 */
export class DeduktEngine {
  private readonly formatter = new LatexFormatter();
  private readonly loader = new ModuleLoader();

  /**
   * Runs the full single-source pipeline (`scan -> lex -> parse -> elaborate ->
   * resolve -> typecheck -> optional kernel verification`) without throwing on user errors.
   */
  checkSource(source: string, options: CheckOptions = {}): CheckResult {
    const file = options.file ?? '<input>.dk';
    const scanned = scan(source);
    const totalLines = source.split(/\r?\n/).length;
    const codeRanges = scanned.regions.map(([startLine, endLine]) => ({ startLine, endLine }));
    const ignoredRanges = this.computeIgnoredRanges(codeRanges, totalLines);

    const warnings: EngineDiagnostic[] = scanned.warnings.map((w) => ({
      code: w.code as DiagnosticCode,
      severity: 'warning',
      message: w.message,
      span: { file, line: w.line, col: 1, endLine: w.line, endCol: 1 },
      file,
    }));

    if (scanned.unclosed !== null) {
      return {
        ok: false,
        file,
        source,
        diagnostics: [
          {
            code: 'E1006',
            severity: 'error',
            message: `unclosed context opened at line ${scanned.unclosed}`,
            span: { file, line: scanned.unclosed, col: 1, endLine: scanned.unclosed, endCol: 1 },
            file,
          },
        ],
        warnings,
        codeRanges,
        ignoredRanges,
        ast: null,
        resolved: null,
        typed: null,
        project: null,
        kernelResult: null,
      };
    }

    const lexRes = lex(scanned.code);
    if (lexRes.errors.length > 0) {
      return {
        ok: false,
        file,
        source,
        diagnostics: lexRes.errors.map((c) => ({
          code: c as DiagnosticCode,
          severity: 'error',
          message: `lexical error (${c})`,
          span: { file, line: 1, col: 1, endLine: 1, endCol: 1 },
          file,
        })),
        warnings,
        codeRanges,
        ignoredRanges,
        ast: null,
        resolved: null,
        typed: null,
        project: null,
        kernelResult: null,
      };
    }

    const syntaxDiags: EngineDiagnostic[] = [];
    class Collector extends BaseErrorListener {
      override syntaxError(_r: unknown, _s: unknown, line: number, col: number, msg: string) {
        syntaxDiags.push({
          code: 'E2001',
          severity: 'error',
          message: msg,
          span: { file, line, col: col + 1, endLine: line, endCol: col + 2 },
          file,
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
      return {
        ok: false,
        file,
        source,
        diagnostics: syntaxDiags,
        warnings,
        codeRanges,
        ignoredRanges,
        ast: null,
        resolved: null,
        typed: null,
        project: null,
        kernelResult: null,
      };
    }

    let ast: ModuleNode | null = null;
    let resolved: ResolvedModule | null = null;
    let typed: TypedModule | null = null;

    try {
      const rawAst = elaborateCore(tree, { file, allowSurface: true });
      ast = this.applyLocalNotations(rawAst, file);
      resolved = resolveCore(ast, { defaultModuleName: ast.pkg ?? file });
      typed = typecheckCore(resolved, {
        profile: options.proof ? 'proof' : 'core',
        allowCompileTimeInspection: options.comptime ?? false,
      });
      const kernelResult = options.proof ? verifyModuleInKernel(ast) : null;

      return {
        ok: true,
        file,
        source,
        diagnostics: [],
        warnings,
        codeRanges,
        ignoredRanges,
        ast,
        resolved,
        typed,
        project: null,
        kernelResult,
      };
    } catch (err) {
      return {
        ok: false,
        file,
        source,
        diagnostics: [this.errorToDiagnostic(err, file)],
        warnings,
        codeRanges,
        ignoredRanges,
        ast,
        resolved,
        typed,
        project: null,
        kernelResult: null,
      };
    }
  }

  /**
   * Checks a multi-file `.dk` project starting from `entryFile` via `ModuleLoader`,
   * returning structured diagnostics, aggregated `W1001` warnings, and entry ranges
   * without throwing on user errors.
   */
  checkProject(entryFile: string, options: CheckOptions = {}): CheckResult {
    let source = '';
    let codeRanges: LineRange[] = [];
    let ignoredRanges: LineRange[] = [];

    try {
      source = options.overlays?.get(entryFile) ?? readFileSync(entryFile, 'utf8');
      const scanned = scan(source);
      const totalLines = source.split(/\r?\n/).length;
      codeRanges = scanned.regions.map(([startLine, endLine]) => ({ startLine, endLine }));
      ignoredRanges = this.computeIgnoredRanges(codeRanges, totalLines);
    } catch {
      // Handled cleanly by ModuleLoader below
    }

    try {
      const loader = new ModuleLoader();
      const project = options.proof
        ? loader.checkProof(entryFile, {
            rootDir: options.rootDir,
            allowCompileTimeInspection: options.comptime,
            overlays: options.overlays,
          })
        : loader.check(entryFile, {
            rootDir: options.rootDir,
            allowCompileTimeInspection: options.comptime,
            overlays: options.overlays,
          });

      const warnings: EngineDiagnostic[] = project.warnings.map((w) => ({
        code: w.code,
        severity: 'warning',
        message: w.message,
        span: { file: w.file, line: w.line, col: 1, endLine: w.line, endCol: 1 },
        file: w.file,
      }));

      return {
        ok: true,
        file: project.entryFile,
        source: project.entry.rawSource,
        diagnostics: [],
        warnings,
        codeRanges,
        ignoredRanges,
        ast: project.entry.ast,
        resolved: project.entry.resolved,
        typed: project.entry.typed,
        project,
        kernelResult: project.kernelResult ?? null,
      };
    } catch (err) {
      return {
        ok: false,
        file: entryFile,
        source,
        diagnostics: [this.errorToDiagnostic(err, entryFile)],
        warnings: [],
        codeRanges,
        ignoredRanges,
        ast: null,
        resolved: null,
        typed: null,
        project: null,
        kernelResult: null,
      };
    }
  }

  /**
   * Returns hover / go-to-definition / active `op?` notation info for the
   * innermost AST symbol, operator, type, declaration, or expression at 1-based `(line, col)`.
   */
  inspectAt(result: CheckResult, line: number, col: number): InspectInfo | null {
    if (!result.ast || !result.resolved || !result.typed) return null;
    const { ast, resolved, typed } = result;

    const candidates: { readonly info: InspectInfo; readonly size: number; readonly priority: number }[] = [];

    const addCandidate = (info: InspectInfo, priority: number): void => {
      if (!this.spanContains(info.span, line, col)) return;
      candidates.push({ info, size: this.spanSize(info.span), priority });
    };

    const lookupNotations = (symName: string): NotationInfo[] => {
      try {
        return resolved.notationPool.inspect(symName, 'summary');
      } catch {
        return [];
      }
    };

    const visitType = (ty: TypeExpr): void => {
      if (ty.kind === 'NamedType') {
        const sym = resolved.typeRefs.get(ty);
        const entry = sym ? resolved.symbols.get(sym) : undefined;
        const name = ty.name.join('.');
        addCandidate(
          {
            kind: 'type',
            name,
            type: null,
            formattedType: name,
            span: ty.span,
            definitionSpan: entry && entry.span.line >= 1 ? entry.span : null,
            symbolKind: entry?.kind ?? null,
            notations: [],
          },
          4,
        );
        for (const ta of ty.typeArgs) visitType(ta.type);
      } else if (ty.kind === 'FunctionType') {
        for (const p of ty.params) visitType(p.type);
        visitType(ty.returnType);
      } else if (ty.kind === 'ProductType') {
        for (const f of ty.fields) visitType(f);
      } else if (ty.kind === 'SumType') {
        for (const v of ty.variants) visitType(v);
      }
    };

    const visitExpr = (e: Expr): void => {
      const exprTy = typed.exprTypes.get(e) ?? null;

      if (e.kind === 'Ident') {
        const refs = resolved.identRefs.get(e);
        const entry: SymbolEntry | undefined = refs && refs.length > 0 ? refs[0] : undefined;
        const symTy = entry ? (typed.symbolTypes.get(symbolKey(entry.sym)) ?? null) : null;
        const finalTy = exprTy ?? symTy;
        const notations = lookupNotations(e.name);
        const isOp = entry?.kind === 'BuiltinOp' || notations.length > 0;
        addCandidate(
          {
            kind: isOp ? 'operator' : 'symbol',
            name: e.name,
            type: finalTy,
            formattedType: finalTy ? formatType(finalTy) : null,
            span: e.span,
            definitionSpan: entry && entry.span.line >= 1 ? entry.span : null,
            symbolKind: entry?.kind ?? null,
            notations,
          },
          5,
        );
        return;
      }

      if (e.kind === 'CallExpr') {
        // Check if callee is an infix/prefix operator synthesized during elaboration
        if (e.callee.kind === 'Ident') {
          const refs = resolved.identRefs.get(e.callee);
          const entry = refs && refs.length > 0 ? refs[0] : undefined;
          const notations = lookupNotations(e.callee.name);
          if (entry?.kind === 'BuiltinOp' || notations.length > 0) {
            addCandidate(
              {
                kind: 'operator',
                name: e.callee.name,
                type: exprTy,
                formattedType: exprTy ? formatType(exprTy) : null,
                span: e.callee.span,
                definitionSpan: entry && entry.span.line >= 1 ? entry.span : null,
                symbolKind: entry?.kind ?? null,
                notations,
              },
              6,
            );
          }
        }
        visitExpr(e.callee);
        for (const a of e.args) visitExpr(a.value);
      } else if (e.kind === 'MemberAccess') {
        visitExpr(e.receiver);
        const recvTy = typed.exprTypes.get(e.receiver);
        let defSpan: SourceSpan | null = null;
        if (recvTy && recvTy.kind === 'Context') {
          const ctxEntry = resolved.symbols.get(recvTy.sym);
          const mEntries = ctxEntry?.members?.get(e.member);
          if (mEntries && mEntries.length > 0 && mEntries[0].span.line >= 1) {
            defSpan = mEntries[0].span;
          }
        }
        addCandidate(
          {
            kind: 'symbol',
            name: e.member,
            type: exprTy,
            formattedType: exprTy ? formatType(exprTy) : null,
            span: e.span,
            definitionSpan: defSpan,
            symbolKind: null,
            notations: [],
          },
          3,
        );
      } else if (e.kind === 'BlockExpr') {
        for (const s of e.stmts) visitStmt(s);
        visitExpr(e.result);
      } else if (e.kind === 'IfExpr') {
        visitExpr(e.cond);
        visitExpr(e.thenBranch);
        visitExpr(e.elseBranch);
      } else if (e.kind === 'WhenExpr') {
        if (e.scrutinee) visitExpr(e.scrutinee);
        for (const b of e.branches) {
          if (b.guard) visitExpr(b.guard);
          visitExpr(b.body);
        }
      } else if (e.kind === 'TryExpr') {
        visitExpr(e.body);
        for (const c of e.catches) {
          visitType(c.errorType);
          visitExpr(c.body);
        }
        if (e.finallyBlock) visitExpr(e.finallyBlock);
      } else if (e.kind === 'LambdaExpr') {
        for (const p of e.params) visitType(p.type);
        visitType(e.returnType);
        visitExpr(e.body);
      } else if (e.kind === 'TupleExpr') {
        for (const el of e.elements) visitExpr(el);
      } else if (e.kind === 'IndexExpr') {
        visitExpr(e.receiver);
        for (const idx of e.indices) visitExpr(idx);
      } else if (e.kind === 'ReturnExpr') {
        if (e.value) visitExpr(e.value);
      } else if (e.kind === 'ThrowExpr') {
        visitExpr(e.value);
      } else if (e.kind === 'QuoteExpr') {
        visitExpr(e.inner);
      } else if (e.kind === 'SpliceExpr') {
        visitExpr(e.metaExpr);
      }

      if (exprTy) {
        addCandidate(
          {
            kind: 'expression',
            name: null,
            type: exprTy,
            formattedType: formatType(exprTy),
            span: e.span,
            definitionSpan: null,
            symbolKind: null,
            notations: [],
          },
          1,
        );
      }
    };

    const visitStmt = (s: Stmt): void => {
      if (s.kind === 'ValBind' || s.kind === 'MutBind') {
        if (s.typeAnn) visitType(s.typeAnn);
        visitExpr(s.init);
        const sym = resolved.declSymbols.get(s);
        const ty = sym ? (typed.symbolTypes.get(symbolKey(sym)) ?? null) : null;
        addCandidate(
          {
            kind: 'declaration',
            name: s.name,
            type: ty,
            formattedType: ty ? formatType(ty) : null,
            span: s.span,
            definitionSpan: s.span,
            symbolKind: s.kind === 'MutBind' ? 'Mut' : 'Val',
            notations: [],
          },
          2,
        );
      } else if (s.kind === 'MultiBind') {
        if (s.typeAnn) visitType(s.typeAnn);
        visitExpr(s.init);
      } else if (s.kind === 'ExprStmt') {
        visitExpr(s.expr);
      } else if (s.kind === 'ReturnExpr') {
        if (s.value) visitExpr(s.value);
      } else if (s.kind === 'ThrowExpr') {
        visitExpr(s.value);
      } else if (s.kind === 'DeclStmt') {
        visitDecl(s.decl);
      }
    };

    const visitDecl = (d: Decl): void => {
      if (d.kind === 'DefDecl') {
        if (d.typeAnn) visitType(d.typeAnn);
        visitExpr(d.init);
        const sym = resolved.declSymbols.get(d);
        const ty = sym ? (typed.symbolTypes.get(symbolKey(sym)) ?? null) : null;
        addCandidate(
          {
            kind: 'declaration',
            name: d.name,
            type: ty,
            formattedType: ty ? formatType(ty) : null,
            span: d.span,
            definitionSpan: d.span,
            symbolKind: 'Def',
            notations: [],
          },
          2,
        );
      } else if (d.kind === 'ContextDecl') {
        for (const m of d.members) {
          if (m.kind === 'DefDecl' || m.kind === 'ContextDecl' || m.kind === 'SealedDecl') {
            visitDecl(m);
          }
        }
        const sym = resolved.declSymbols.get(d);
        const ty = sym ? (typed.symbolTypes.get(symbolKey(sym)) ?? null) : null;
        addCandidate(
          {
            kind: 'declaration',
            name: d.name,
            type: ty,
            formattedType: ty ? formatType(ty) : d.name,
            span: d.span,
            definitionSpan: d.span,
            symbolKind: 'Context',
            notations: [],
          },
          2,
        );
      } else if (d.kind === 'SealedDecl') {
        const sym = resolved.declSymbols.get(d);
        const ty = sym ? (typed.symbolTypes.get(symbolKey(sym)) ?? null) : null;
        addCandidate(
          {
            kind: 'declaration',
            name: d.name,
            type: ty,
            formattedType: ty ? formatType(ty) : d.name,
            span: d.span,
            definitionSpan: d.span,
            symbolKind: 'Sealed',
            notations: [],
          },
          2,
        );
      }
    };

    for (const d of ast.decls) visitDecl(d);
    for (const s of ast.script) visitStmt(s);

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.size - b.size || b.priority - a.priority);
    return candidates[0].info;
  }

  /** Creates a persistent incremental evaluation session. */
  createSession(options?: SessionOptions): DeduktSession {
    return new DeduktSession(options);
  }

  /** Formats a runtime `Value` or symbolic `Expr` into LaTeX math. */
  formatLatex(input: Value | Expr): string {
    return this.formatter.format(input);
  }

  /** Renders an in-memory `.dk` source string to `.tex`. */
  renderDkToTex(source: string, options?: TexRenderOptions): TexRenderResult {
    return new TexRenderer(this, this.formatter).render(source, options);
  }

  /** Renders a `.dk` file on disk (with multi-file import support) to `.tex`. */
  renderFileToTex(filePath: string, options?: TexRenderOptions): TexRenderResult {
    return new TexRenderer(this, this.formatter).renderFile(filePath, options);
  }

  /** Exposes the underlying `ModuleLoader` instance. */
  getLoader(): ModuleLoader {
    return this.loader;
  }

  // --------------------------------------------------------------------------
  // Internal Helpers
  // --------------------------------------------------------------------------

  private computeIgnoredRanges(codeRanges: readonly LineRange[], totalLines: number): LineRange[] {
    const ignored: LineRange[] = [];
    let cursor = 1;
    for (const r of codeRanges) {
      if (cursor < r.startLine) {
        ignored.push({ startLine: cursor, endLine: r.startLine - 1 });
      }
      cursor = Math.max(cursor, r.endLine + 1);
    }
    if (cursor <= totalLines) {
      ignored.push({ startLine: cursor, endLine: totalLines });
    }
    return ignored;
  }

  private applyLocalNotations(ast: ModuleNode, file: string): ModuleNode {
    const pool = new ScopedNotationPool('module', { name: ast.pkg ?? file }, createCoreNotationPool());
    let hasTop = false;
    for (const n of ast.decls) {
      if (n.kind === 'NotationDecl') {
        pool.addNotationDecl(n);
        hasTop = true;
      }
    }
    const hasScriptBlock = ast.script.length > 0;
    if (!hasTop && !hasScriptBlock) return ast;
    return new SurfaceElaborator(pool, {}).elaborateModule(ast);
  }

  private errorToDiagnostic(err: unknown, fallbackFile: string): EngineDiagnostic {
    if (err instanceof DeduktDiagnosticError) {
      const span = err.diagnostic.span;
      return {
        code: err.diagnostic.code,
        severity: err.diagnostic.severity,
        message: err.diagnostic.message,
        span,
        file: span.file ?? fallbackFile,
      };
    }
    const msg = err instanceof Error ? err.message : String(err);
    const code = err instanceof Error && err.name === 'UnsupportedNodeError' ? 'UNSUP' : 'INTERNAL';
    return {
      code,
      severity: 'error',
      message: msg,
      span: { file: fallbackFile, line: 1, col: 1, endLine: 1, endCol: 1 },
      file: fallbackFile,
    };
  }

  private spanContains(span: SourceSpan, line: number, col: number): boolean {
    if (span.line <= 0) return false;
    if (line < span.line || line > span.endLine) return false;
    if (line === span.line && col < span.col) return false;
    if (line === span.endLine && col > Math.max(span.endCol, span.col)) return false;
    return true;
  }

  private spanSize(span: SourceSpan): number {
    return (span.endLine - span.line) * 10_000 + Math.max(0, span.endCol - span.col);
  }
}
