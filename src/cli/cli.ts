import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BaseErrorListener, CharStream, CommonTokenStream } from 'antlr4ng';
import { DeduKtLexer } from '../generated/DeduKtLexer.ts';
import { DeduKtParser } from '../generated/DeduKtParser.ts';
import { scan } from '../frontend/index.ts';
import { lex } from '../frontend/index.ts';
import { elaborateCore } from '../notation/index.ts';
import { formatRuntimeValue } from '../runtime/index.ts';
import { ModuleLoader } from '../loader/index.ts';
import { PkgManager } from '../pkg/index.ts';
import { buildNativeProject, type GpuTarget, type NativeArtifactKind } from '../compiler/index.ts';
import { renderFileToTex } from '../api/index.ts';
import { DeduktDiagnosticError, type SourceSpan } from '../diagnostics/index.ts';
import type { Command } from './Command.ts';
import type { FormattedError } from './FormattedError.ts';

function formatSnippet(src: string, span?: SourceSpan): string {
  if (!span || span.line < 1) return '';
  const lines = src.split(/\r?\n/);
  const lineText = lines[span.line - 1];
  if (lineText === undefined) return '';
  const col = Math.max(1, span.col || 1);
  const gutter = String(span.line);
  const pad = ' '.repeat(gutter.length);
  const caretLen =
    span.endLine === span.line && span.endCol > col ? Math.min(span.endCol - col, Math.max(1, lineText.length - col + 1)) : 1;
  return `  ${pad} |\n  ${gutter} | ${lineText}\n  ${pad} | ${' '.repeat(col - 1)}${'^'.repeat(caretLen)}`;
}

function printDiagnostic(file: string, src: string, severity: 'error' | 'warning', d: FormattedError): void {
  const targetFile = d.span?.file ?? file;
  let targetSrc = src;
  if (d.span?.file && d.span.file !== file && existsSync(d.span.file)) {
    try {
      targetSrc = readFileSync(d.span.file, 'utf8');
    } catch {
      targetSrc = src;
    }
  }
  const loc = d.span ? `${targetFile}:${d.span.line}:${d.span.col}` : targetFile;
  process.stderr.write(`${loc}: ${severity}[${d.code}]: ${d.message}\n`);
  const snippet = formatSnippet(targetSrc, d.span);
  if (snippet) process.stderr.write(`${snippet}\n`);
}

function safeJson(value: unknown): string {
  return JSON.stringify(
    value,
    (_key, v) => (typeof v === 'bigint' ? `${v.toString()}n` : v),
    2,
  );
}

function parseProgram(file: string, rawSrc: string): { code: string; tree: ReturnType<DeduKtParser['deduktFile']> } | null {
  const scanned = scan(rawSrc);
  for (const w of scanned.warnings) {
    printDiagnostic(file, rawSrc, 'warning', {
      code: w.code,
      message: w.message,
      span: { line: w.line, col: 1, endLine: w.line, endCol: 1 },
    });
  }
  if (scanned.unclosed !== null) {
    printDiagnostic(file, rawSrc, 'error', {
      code: 'E1006',
      message: `unclosed context opened at line ${scanned.unclosed}`,
      span: { line: scanned.unclosed, col: 1, endLine: scanned.unclosed, endCol: 1 },
    });
    return null;
  }

  const lexResult = lex(scanned.code);
  if (lexResult.errors.length > 0) {
    for (const code of lexResult.errors) {
      printDiagnostic(file, rawSrc, 'error', {
        code,
        message: 'lexical error',
      });
    }
    return null;
  }

  const syntaxErrors: FormattedError[] = [];
  class Collector extends BaseErrorListener {
    override syntaxError(_r: unknown, _s: unknown, line: number, col: number, msg: string) {
      syntaxErrors.push({
        code: 'E2001',
        message: msg,
        span: { line, col: col + 1, endLine: line, endCol: col + 2 },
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

  if (syntaxErrors.length > 0) {
    for (const e of syntaxErrors) {
      printDiagnostic(file, rawSrc, 'error', e);
    }
    return null;
  }
  return { code: scanned.code, tree };
}

function usage(): void {
  process.stderr.write('Usage: dedukt <check|run|ast|render> [--proof] [--comptime] [--eval] [--standalone] [--root <dir>] [--out <file.tex>] <file.dk>\n');
}

export function main(argv: string[] = process.argv.slice(2)): number {
  if (argv[0] === 'pkg') {
    const sub = argv[1];
    const pkgFlags = new Set(argv.slice(2).filter((a) => a.startsWith('--')));
    const pkgPos = argv.slice(2).filter((a) => !a.startsWith('--'));
    let projDir = process.cwd();
    let cacheDir: string | undefined;
    for (const f of pkgFlags) {
      if (f.startsWith('--dir=')) projDir = f.slice('--dir='.length);
      if (f.startsWith('--cache=')) cacheDir = f.slice('--cache='.length);
    }
    const pm = new PkgManager(projDir, {
      cacheRoot: cacheDir,
      offline: pkgFlags.has('--offline'),
    });
    try {
      if (sub === 'init') {
        const p = pm.init(pkgPos[0]);
        process.stdout.write(`initialized ${p}\n`);
        return 0;
      }
      if (sub === 'add' && pkgPos.length >= 2) {
        pm.add(pkgPos[0], pkgPos[1]);
        process.stdout.write(`added ${pkgPos[0]} = ${pkgPos[1]}\n`);
        return 0;
      }
      if (sub === 'remove' && pkgPos.length >= 1) {
        pm.remove(pkgPos[0]);
        process.stdout.write(`removed ${pkgPos[0]}\n`);
        return 0;
      }
      if (sub === 'install') {
        const lock = pm.install({ locked: pkgFlags.has('--locked') });
        process.stdout.write(`installed ${lock.packages.length} package(s)\n`);
        return 0;
      }
      if (sub === 'verify') {
        const lock = pm.verify(pkgFlags.has('--remote'));
        process.stdout.write(`verified ${lock.packages.length} package(s)\n`);
        return 0;
      }
      if (sub === 'tree') {
        process.stdout.write(pm.tree());
        return 0;
      }
      if (sub === 'vendor') {
        const dirs = pm.vendor();
        process.stdout.write(`vendored ${dirs.length} package(s)\n`);
        return 0;
      }
      if (sub === 'audit') {
        const rep = pm.audit(pkgFlags.has('--strict'));
        process.stdout.write(`audited ${rep.packagesScanned} package(s): ${rep.ffiFindings.length} FFI, ${rep.axiomFindings.length} axiom(s)\n`);
        return 0;
      }
      process.stderr.write('Usage: dedukt pkg <init|add|remove|install|verify|tree|vendor|audit> [args] [--offline] [--locked] [--strict]\n');
      return 2;
    } catch (err) {
      const msg = err instanceof DeduktDiagnosticError ? `${err.diagnostic.code}: ${err.diagnostic.message}` : String(err);
      process.stderr.write(`dedukt pkg error: ${msg}\n`);
      return 1;
    }
  }
  const flags = new Set<string>();
  const positional: string[] = [];
  let rootDir: string | undefined;
  let outFile: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--proof' || arg === '--comptime' || arg === '--eval' || arg === '--standalone' || arg === '--openmp') {
      flags.add(arg);
    } else if (arg === '-o') {
      const next = argv[++i];
      if (!next) { usage(); return 2; }
      outFile = next;
    } else if (arg.startsWith('--kind=') || arg.startsWith('--opt=') || arg.startsWith('--gpu=')) {
      flags.add(arg);
    } else if (arg === '--out') {
      const next = argv[++i];
      if (!next || next.startsWith('--')) {
        usage();
        return 2;
      }
      outFile = next;
    } else if (arg.startsWith('--out=')) {
      outFile = arg.slice('--out='.length);
      if (!outFile) {
        usage();
        return 2;
      }
    } else if (arg === '--root') {
      const next = argv[++i];
      if (!next || next.startsWith('--')) {
        usage();
        return 2;
      }
      rootDir = next;
    } else if (arg.startsWith('--root=')) {
      rootDir = arg.slice('--root='.length);
      if (!rootDir) {
        usage();
        return 2;
      }
    } else if (arg.startsWith('--')) {
      usage();
      return 2;
    } else {
      positional.push(arg);
    }
  }

  const [cmd, file] = positional;
  if (!cmd || !file || positional.length !== 2 || !['check', 'run', 'ast', 'render', 'build'].includes(cmd)) {
    usage();
    return 2;
  }
  if (!file.endsWith('.dk')) {
    process.stderr.write(`${file}: error[SRC-FILE-001]: source file must have suffix .dk\n`);
    return 2;
  }

  let rawSrc: string;
  try {
    rawSrc = readFileSync(file, 'utf8');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`${file}: error: cannot read file (${msg})\n`);
    return 2;
  }

  if ((cmd as Command) === 'ast') {
    const parsed = parseProgram(file, rawSrc);
    if (!parsed) return 1;
    try {
      const mod = elaborateCore(parsed.tree, { file, allowSurface: true });
      process.stdout.write(`${safeJson(mod)}\n`);
      return 0;
    } catch (err) {
      if (err instanceof DeduktDiagnosticError) {
        printDiagnostic(file, rawSrc, 'error', {
          code: err.diagnostic.code,
          message: err.diagnostic.message,
          span: err.diagnostic.span,
        });
        return 1;
      }
      const msg = err instanceof Error ? err.message : String(err);
      const code = err instanceof Error && err.name === 'UnsupportedNodeError' ? 'UNSUP' : 'INTERNAL';
      printDiagnostic(file, rawSrc, 'error', { code, message: msg });
      return 1;
    }
  }

  if ((cmd as Command) === 'render') {
    const res = renderFileToTex(file, {
      rootDir,
      eval: flags.has('--eval'),
      proof: flags.has('--proof'),
      comptime: flags.has('--comptime'),
      standalone: flags.has('--standalone'),
    });
    for (const w of res.warnings) {
      printDiagnostic(w.file, rawSrc, 'warning', {
        code: w.code,
        message: w.message,
        span: w.span,
      });
    }
    if (!res.ok) {
      for (const d of res.diagnostics) {
        printDiagnostic(d.file, rawSrc, 'error', {
          code: d.code,
          message: d.message,
          span: d.span,
        });
      }
      return 1;
    }
    if (outFile) {
      writeFileSync(outFile, res.tex, 'utf8');
    } else {
      process.stdout.write(res.tex);
    }
    return 0;
  }

  const loader = new ModuleLoader();
  const loadOpts = {
    rootDir,
    allowCompileTimeInspection: flags.has('--comptime'),
  };

  try {
    if ((cmd as Command) === 'build') {
      let kind: NativeArtifactKind = 'bin';
      let optLevel: 0 | 2 | 3 = 2;
      let outPath = file.replace(/\.dk$/, '');
      let gpuTarget: GpuTarget | undefined;
      const rawArgs = process.argv.slice(2);
      for (let i = 0; i < rawArgs.length; i++) {
        const a = rawArgs[i];
        if (a === '-o' && i + 1 < rawArgs.length) outPath = rawArgs[++i];
        else if (a.startsWith('--kind=')) kind = a.slice('--kind='.length) as NativeArtifactKind;
        else if (a.startsWith('--opt=')) optLevel = Number(a.slice('--opt='.length)) as 0 | 2 | 3;
        else if (a.startsWith('--gpu=')) gpuTarget = a.slice('--gpu='.length) as GpuTarget;
      }
      if (kind === 'shared' && !outPath.endsWith('.so') && !outPath.endsWith('.dylib')) {
        outPath = `${outPath}.so`;
      } else if (kind === 'static' && !outPath.endsWith('.a')) {
        outPath = `${outPath}.a`;
      }
      const res = buildNativeProject(file, {
        ...loadOpts,
        kind,
        outputPath: outPath,
        optLevel,
        openmp: flags.has('--openmp'),
        gpuTarget,
      });
      if (res.gpuSource && gpuTarget) {
        const gpuExt = gpuTarget === 'cuda' ? '.cu' : '.comp';
        writeFileSync(`${outPath}${gpuExt}`, res.gpuSource, 'utf8');
      }
      process.stdout.write(`built ${res.kind}: ${res.outputPath}${res.headerPath ? ` (+ ${res.headerPath})` : ''}\n`);
      return 0;
    }

    if ((cmd as Command) === 'check') {
      const project = flags.has('--proof')
        ? loader.checkProof(file, loadOpts)
        : loader.check(file, loadOpts);
      for (const w of project.warnings) {
        const wSrc = project.byFile.get(w.file)?.rawSource ?? rawSrc;
        printDiagnostic(w.file, wSrc, 'warning', {
          code: w.code,
          message: w.message,
          span: { file: w.file, line: w.line, col: 1, endLine: w.line, endCol: 1 },
        });
      }
      process.stdout.write(`${file}: ok\n`);
      return 0;
    }

    const { project, evalResult } = loader.run(file, loadOpts);
    for (const w of project.warnings) {
      const wSrc = project.byFile.get(w.file)?.rawSource ?? rawSrc;
      printDiagnostic(w.file, wSrc, 'warning', {
        code: w.code,
        message: w.message,
        span: { file: w.file, line: w.line, col: 1, endLine: w.line, endCol: 1 },
      });
    }
    for (const line of evalResult.stdout) {
      process.stdout.write(`${line}\n`);
    }
    if (evalResult.raised !== null) {
      printDiagnostic(file, rawSrc, 'error', {
        code: 'RUNTIME',
        message: formatRuntimeValue(evalResult.raised),
      });
      return 1;
    }
    process.stdout.write(`${formatRuntimeValue(evalResult.value!)}\n`);
    return 0;
  } catch (err) {
    if (err instanceof DeduktDiagnosticError) {
      printDiagnostic(file, rawSrc, 'error', {
        code: err.diagnostic.code,
        message: err.diagnostic.message,
        span: err.diagnostic.span,
      });
      return 1;
    }
    const msg = err instanceof Error ? err.message : String(err);
    const code = err instanceof Error && err.name === 'UnsupportedNodeError' ? 'UNSUP' : 'INTERNAL';
    printDiagnostic(file, rawSrc, 'error', { code, message: msg });
    return 1;
  }
}

process.exitCode = main();
