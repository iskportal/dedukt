import { readFileSync } from 'node:fs';
import { scan } from '../frontend/index.ts';
import { evalCore, type Value } from '../runtime/index.ts';
import { DeduktEngine } from './DeduktEngine.ts';
import { LatexFormatter } from './LatexFormatter.ts';
import type { TexRenderOptions } from './TexRenderOptions.ts';
import type { TexRenderResult } from './TexRenderResult.ts';

/**
 * Renders literate `.dk` files (Ch. 3 ignored-text prose + code regions)
 * into clean LaTeX (`.tex`), emitting prose verbatim and code regions as
 * `lstlisting[language=DeduKt]` blocks, with optional proof verification and
 * evaluated LaTeX math outputs.
 */
export class TexRenderer {
  private readonly engine: DeduktEngine;
  private readonly formatter: LatexFormatter;

  constructor(engine?: DeduktEngine, formatter?: LatexFormatter) {
    this.engine = engine ?? new DeduktEngine();
    this.formatter = formatter ?? new LatexFormatter();
  }

  /** Renders an in-memory `.dk` source string to `.tex`. */
  render(source: string, options: TexRenderOptions = {}): TexRenderResult {
    const file = options.file ?? '<input>.dk';
    const check = this.engine.checkSource(source, {
      file,
      proof: options.proof,
      comptime: options.comptime,
    });

    if ((options.proof || options.eval) && !check.ok) {
      return {
        ok: false,
        tex: '',
        diagnostics: check.diagnostics,
        warnings: check.warnings,
        evaluatedValue: null,
        evaluatedLatex: null,
      };
    }

    let evaluatedValue: Value | null = null;
    let evaluatedLatex: string | null = null;
    let stdoutLines: readonly string[] = [];

    if (options.eval && check.typed) {
      const evalRes = evalCore(check.typed);
      if (evalRes.raised !== null) {
        return {
          ok: false,
          tex: '',
          diagnostics: [
            {
              code: 'RUNTIME',
              severity: 'error',
              message: this.formatter.formatValue(evalRes.raised),
              span: { file, line: 1, col: 1, endLine: 1, endCol: 1 },
              file,
            },
          ],
          warnings: check.warnings,
          evaluatedValue: null,
          evaluatedLatex: null,
        };
      }
      evaluatedValue = evalRes.value;
      evaluatedLatex = evaluatedValue ? this.formatter.formatValue(evaluatedValue) : null;
      stdoutLines = evalRes.stdout;
    }

    const body = this.assembleTexBody(source, evaluatedValue, evaluatedLatex, stdoutLines, Boolean(options.eval));
    const tex = options.standalone ? this.wrapStandalone(body, options.title) : body;

    return {
      ok: true,
      tex,
      diagnostics: [],
      warnings: check.warnings,
      evaluatedValue,
      evaluatedLatex,
    };
  }

  /** Renders a `.dk` file on disk (supporting multi-file `using` imports via `ModuleLoader`). */
  renderFile(filePath: string, options: TexRenderOptions = {}): TexRenderResult {
    const rawSource = readFileSync(filePath, 'utf8');
    const check = this.engine.checkProject(filePath, {
      rootDir: options.rootDir,
      proof: options.proof,
      comptime: options.comptime,
    });

    if ((options.proof || options.eval) && !check.ok) {
      return {
        ok: false,
        tex: '',
        diagnostics: check.diagnostics,
        warnings: check.warnings,
        evaluatedValue: null,
        evaluatedLatex: null,
      };
    }

    let evaluatedValue: Value | null = null;
    let evaluatedLatex: string | null = null;
    let stdoutLines: readonly string[] = [];

    if (options.eval && check.typed) {
      const importedModules = check.project
        ? check.project.modules.slice(0, -1).map((m) => m.typed)
        : [];
      const evalRes = evalCore(check.typed, { importedModules });
      if (evalRes.raised !== null) {
        return {
          ok: false,
          tex: '',
          diagnostics: [
            {
              code: 'RUNTIME',
              severity: 'error',
              message: this.formatter.formatValue(evalRes.raised),
              span: { file: filePath, line: 1, col: 1, endLine: 1, endCol: 1 },
              file: filePath,
            },
          ],
          warnings: check.warnings,
          evaluatedValue: null,
          evaluatedLatex: null,
        };
      }
      evaluatedValue = evalRes.value;
      evaluatedLatex = evaluatedValue ? this.formatter.formatValue(evaluatedValue) : null;
      stdoutLines = evalRes.stdout;
    }

    const body = this.assembleTexBody(rawSource, evaluatedValue, evaluatedLatex, stdoutLines, Boolean(options.eval));
    const tex = options.standalone ? this.wrapStandalone(body, options.title) : body;

    return {
      ok: true,
      tex,
      diagnostics: [],
      warnings: check.warnings,
      evaluatedValue,
      evaluatedLatex,
    };
  }

  private assembleTexBody(
    source: string,
    evaluatedValue: Value | null,
    evaluatedLatex: string | null,
    stdoutLines: readonly string[],
    includeEval: boolean,
  ): string {
    const scanned = scan(source);
    const lines = source.split(/\r?\n/);
    const totalLines = lines.length;
    const chunks: string[] = [];

    let cursor = 1;
    for (const [startLine, endLine] of scanned.regions) {
      if (cursor < startLine) {
        const prose = lines.slice(cursor - 1, startLine - 1).join('\n');
        if (prose.length > 0) chunks.push(prose);
      }
      const codeBlock = lines.slice(startLine - 1, endLine).join('\n');
      chunks.push(`\\begin{lstlisting}[language=DeduKt]\n${codeBlock}\n\\end{lstlisting}`);
      cursor = endLine + 1;
    }

    if (cursor <= totalLines) {
      const trailingProse = lines.slice(cursor - 1).join('\n');
      if (trailingProse.length > 0) chunks.push(trailingProse);
    }

    if (includeEval) {
      if (stdoutLines.length > 0) {
        chunks.push(`\\begin{verbatim}\n${stdoutLines.join('\n')}\n\\end{verbatim}`);
      }
      if (evaluatedLatex !== null && evaluatedValue && evaluatedValue.kind !== 'UnitVal') {
        chunks.push(`\\[\n${evaluatedLatex}\n\\]`);
      }
    }

    return chunks.join('\n\n') + '\n';
  }

  private wrapStandalone(body: string, title?: string): string {
    const titleBlock = title ? `\\title{${title}}\n\\maketitle\n\n` : '';
    return [
      '\\documentclass{article}',
      '\\usepackage{amsmath,amssymb,listings}',
      '\\begin{document}',
      titleBlock + body.trimEnd(),
      '\\end{document}',
      '',
    ].join('\n');
  }
}
