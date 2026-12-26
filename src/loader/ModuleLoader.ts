import { PkgManager } from '../pkg/index.ts';
import { fileURLToPath } from 'node:url';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { BaseErrorListener, CharStream, CommonTokenStream } from 'antlr4ng';
import { DeduKtLexer } from '../generated/DeduKtLexer.ts';
import { DeduKtParser } from '../generated/DeduKtParser.ts';
import type { Decl, Expr, ModuleNode, Stmt } from '../ast/index.ts';
import { DeduktDiagnosticError, type DiagnosticCode } from '../diagnostics/index.ts';
import { lex, scan } from '../frontend/index.ts';
import {
  ScopedNotationPool,
  SurfaceElaborator,
  createCoreNotationPool,
  elaborateCore,
} from '../notation/index.ts';
import {
  Scope,
  SymbolTable,
  extractDottedPath,
  resolveCore,
  typecheckCore,
  type ResolvedModule,
  type TypedModule,
} from '../semantics/index.ts';
import { verifyModulesInKernel } from '../kernel/index.ts';
import { evalCore, type EvalOptions, type EvalResult } from '../runtime/index.ts';
import type { ImportEdge } from './ImportEdge.ts';
import type { LoadedModule } from './LoadedModule.ts';
import type { LoaderOptions } from './LoaderOptions.ts';
import type { LoaderWarning } from './LoaderWarning.ts';
import { ModuleGraph } from './ModuleGraph.ts';
import type { ParsedFileEntry } from './ParsedFileEntry.ts';
import type { ProjectLoadResult } from './ProjectLoadResult.ts';
import type { UsingTargetRef } from './UsingTargetRef.ts';

/**
 * Multi-file directory-tree module loader (`O13.7`, Ch. 3, Ch. 6–7).
 *
 * Projects are plain directory trees of `.dk` files with no manifest or `root.dk`.
 * Handles file discovery, parse caching, package/path mapping, cycle detection,
 * cross-file `notation` activation, visibility (`local`), resolution, type-checking,
 * proof-kernel verification, and topological initialization/execution.
 */
const DEFAULT_STDLIB_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../stdlib');

export class ModuleLoader {
  private readonly cache: Map<string, ParsedFileEntry>;
  private readonly parseCounts = new Map<string, number>();

  constructor(cache?: Map<string, ParsedFileEntry>) {
    this.cache = cache ?? new Map();
  }

  /** Returns how many times `filePath` was actually parsed from disk (for cache verification). */
  getParseCount(filePath: string): number {
    const canon = this.canonicalizePath(filePath);
    return this.parseCounts.get(canon) ?? 0;
  }

  /** Clears the in-memory parse cache and parse counters. */
  clearCache(): void {
    this.cache.clear();
    this.parseCounts.clear();
  }

  /** Loads, resolves, and type-checks a `.dk` entry file and all its transitive dependencies. */
  load(entryFile: string, options: LoaderOptions = {}): ProjectLoadResult {
    const activeCache = options.cache ?? this.cache;
    const overlays = this.canonicalizeOverlays(options.overlays);
    this.assertDkFile(entryFile, overlays);

    const canonEntry = this.canonicalizePath(entryFile);
    const stdlibRootForEntry = this.canonicalizePath(options.stdlibRoot ?? DEFAULT_STDLIB_ROOT);
    const entryParsed = this.parseAndCache(canonEntry, activeCache, overlays, stdlibRootForEntry);
    const rootDir = this.inferRootDir(canonEntry, entryParsed.packageName, options.rootDir);

    // Discover all `.dk` files under rootDir (outside `.dedukt/`, `node_modules/`, `.git/`)
    const discoveredFiles = this.discoverDkFiles(rootDir);
    if (overlays) {
      for (const p of overlays.keys()) {
        if (p.endsWith('.dk') && !discoveredFiles.includes(p)) {
          discoveredFiles.push(p);
        }
      }
    }
    const stdlibRoot = this.canonicalizePath(options.stdlibRoot ?? DEFAULT_STDLIB_ROOT);
    let packageRoots = options.packageRoots;
    if (!packageRoots && existsSync(join(rootDir, 'dedukt.lock'))) {
      const pm = new PkgManager(rootDir, { cacheRoot: options.pkgCacheRoot, offline: true });
      packageRoots = pm.buildPackageRoots();
    }
    const graph = this.buildGraph(rootDir, canonEntry, discoveredFiles, activeCache, overlays, stdlibRoot, packageRoots);

    // Shared symbol table across all modules so SymbolIds and Sealed injections are global
    const symbols = new SymbolTable();
    const resolvedByFile = new Map<string, ResolvedModule>();
    const typedByFile = new Map<string, TypedModule>();
    const loadedByFile = new Map<string, LoadedModule>();
    const loadedOrder: LoadedModule[] = [];
    const allWarnings: LoaderWarning[] = [];

    for (const filePath of graph.getOrder()) {
      const parsed = graph.nodes.get(filePath)!;
      allWarnings.push(...parsed.warnings);

      const deps = graph.getDependencies(filePath);
      const externalModules = this.buildExternalModuleMap(
        rootDir,
        filePath,
        deps,
        graph,
        resolvedByFile,
      );

      // Cross-file surface notation elaboration when imported or local notations apply
      const elaboratedAst = this.elaborateWithActiveNotations(
        parsed,
        externalModules,
      );

      const defaultPkg = parsed.packageName ?? this.filePathToPackageName(rootDir, filePath);
      const resolved = resolveCore(elaboratedAst, {
        defaultModuleName: defaultPkg,
        symbols,
        externalModules,
      });
      resolvedByFile.set(filePath, resolved);

      const importedTyped: TypedModule[] = [];
      for (const prev of loadedOrder) {
        importedTyped.push(prev.typed);
      }

      const typed = typecheckCore(resolved, {
        profile: options.profile ?? 'core',
        allowCompileTimeInspection: options.allowCompileTimeInspection ?? false,
        importedModules: importedTyped,
      });
      typedByFile.set(filePath, typed);

      const loaded: LoadedModule = {
        id: filePath,
        filePath,
        packageName: defaultPkg,
        rawSource: parsed.rawSource,
        ast: elaboratedAst,
        resolved,
        typed,
        warnings: parsed.warnings,
        dependencies: deps,
      };
      loadedByFile.set(filePath, loaded);
      loadedOrder.push(loaded);
    }

    const entry = loadedByFile.get(canonEntry)!;
    return {
      rootDir,
      entryFile: canonEntry,
      entry,
      modules: loadedOrder,
      byFile: loadedByFile,
      warnings: allWarnings,
      graph,
      symbols,
    };
  }

  /** Type-checks the project (alias for `load`). */
  check(entryFile: string, options: LoaderOptions = {}): ProjectLoadResult {
    return this.load(entryFile, options);
  }

  /** Type-checks the project in `'proof'` profile and verifies all modules in the DeduKt-CIC kernel. */
  checkProof(entryFile: string, options: LoaderOptions = {}): ProjectLoadResult {
    const project = this.load(entryFile, { ...options, profile: 'proof' });
    const kernelResult = verifyModulesInKernel(project.modules.map((m) => m.ast));
    return {
      ...project,
      kernelResult,
    };
  }

  /**
   * Loads, type-checks, initializes imported modules once in topological order
   * (without executing imported scripts per `[EXEC-RUN-003]`), and executes the
   * entry file's script (`O13.7`).
   */
  run(
    entryFile: string,
    options: LoaderOptions & EvalOptions = {},
  ): { readonly project: ProjectLoadResult; readonly evalResult: EvalResult } {
    const project = this.load(entryFile, options);
    const importedModules = project.modules
      .slice(0, -1)
      .map((m) => m.typed);
    const evalResult = evalCore(project.entry.typed, {
      ...options,
      importedModules,
    });
    return { project, evalResult };
  }

  // --------------------------------------------------------------------------
  // Path Validation, Root Inference & Directory Discovery
  // --------------------------------------------------------------------------

  private canonicalizeOverlays(
    overlays?: ReadonlyMap<string, string>,
  ): ReadonlyMap<string, string> | undefined {
    if (!overlays || overlays.size === 0) return undefined;
    const map = new Map<string, string>();
    for (const [k, v] of overlays.entries()) {
      map.set(this.canonicalizePath(k), v);
    }
    return map;
  }

  private assertDkFile(filePath: string, overlays?: ReadonlyMap<string, string>): void {
    if (!filePath.endsWith('.dk')) {
      throw new DeduktDiagnosticError(
        'E1001',
        { file: filePath, line: 1, col: 1, endLine: 1, endCol: 1 },
        `SRC-FILE-001: source file '${filePath}' must have suffix .dk`,
      );
    }
    const canon = this.canonicalizePath(filePath);
    if (!existsSync(filePath) && !(overlays && overlays.has(canon))) {
      throw new DeduktDiagnosticError(
        'E1001',
        { file: filePath, line: 1, col: 1, endLine: 1, endCol: 1 },
        `file not found: '${filePath}'`,
      );
    }
  }

  private canonicalizePath(filePath: string): string {
    const abs = resolve(filePath);
    try {
      return realpathSync(abs);
    } catch {
      return abs;
    }
  }

  /**
   * `O13.7`: No `root.dk` or manifest is required.
   * If `explicitRoot` is omitted, infers the nearest ancestor matching the entry
   * file's `package a.b.c;` path (if present), otherwise defaults to `dirname(entryFile)`.
   */
  private inferRootDir(
    canonEntry: string,
    packageName: string | null,
    explicitRoot?: string,
  ): string {
    if (explicitRoot) {
      return this.canonicalizePath(explicitRoot);
    }
    const entryDir = dirname(canonEntry);
    if (!packageName) {
      return entryDir;
    }
    const segs = packageName.split('.');
    const dirParts = entryDir.split(sep).filter(Boolean);
    const stem = basename(canonEntry, '.dk');

    // Case 1: file is `.../a/b/c.dk` declaring `package a.b.c;` -> strip `a/b`
    if (segs.length >= 2 && segs[segs.length - 1] === stem) {
      const parentSegs = segs.slice(0, -1);
      if (
        dirParts.length >= parentSegs.length &&
        parentSegs.every((s, i) => dirParts[dirParts.length - parentSegs.length + i] === s)
      ) {
        let cur = entryDir;
        for (let i = 0; i < parentSegs.length; i++) cur = dirname(cur);
        return cur;
      }
    }

    // Case 2: file is `.../a/b/file.dk` declaring `package a.b;` -> strip `a/b`
    if (
      dirParts.length >= segs.length &&
      segs.every((s, i) => dirParts[dirParts.length - segs.length + i] === s)
    ) {
      let cur = entryDir;
      for (let i = 0; i < segs.length; i++) cur = dirname(cur);
      return cur;
    }

    return entryDir;
  }

  private discoverDkFiles(rootDir: string): string[] {
    const results: string[] = [];
    const skip = new Set(['.dedukt', 'node_modules', '.git']);

    const walk = (dir: string): void => {
      let entries;
      try {
        entries = readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const ent of entries) {
        if (skip.has(ent.name)) continue;
        const full = join(dir, ent.name);
        if (ent.isDirectory()) {
          walk(full);
        } else if (ent.isFile() && ent.name.endsWith('.dk')) {
          results.push(this.canonicalizePath(full));
        }
      }
    };

    walk(rootDir);
    return results;
  }

  private filePathToPackageName(rootDir: string, filePath: string): string {
    const rel = relative(rootDir, filePath).replace(/\.dk$/, '');
    const parts = rel.split(sep).filter((p) => p.length > 0 && p !== '.');
    return parts.length > 0 ? parts.join('.') : basename(filePath, '.dk');
  }

  // --------------------------------------------------------------------------
  // Parsing, Caching & `using` Extraction
  // --------------------------------------------------------------------------

  private parseAndCache(
    canonPath: string,
    cache: Map<string, ParsedFileEntry>,
    overlays?: ReadonlyMap<string, string>,
    stdlibRoot: string = DEFAULT_STDLIB_ROOT,
  ): ParsedFileEntry {
    const hasOverlay = overlays !== undefined && overlays.has(canonPath);
    if (!hasOverlay) {
      const cached = cache.get(canonPath);
      if (cached) return cached;
    }

    this.parseCounts.set(canonPath, (this.parseCounts.get(canonPath) ?? 0) + 1);
    const rawSource = hasOverlay ? overlays.get(canonPath)! : readFileSync(canonPath, 'utf8');
    const scanned = scan(rawSource);
    const warnings: LoaderWarning[] = scanned.warnings.map((w) => ({
      file: canonPath,
      code: w.code as DiagnosticCode,
      message: w.message,
      line: w.line,
    }));

    if (scanned.unclosed !== null) {
      throw new DeduktDiagnosticError(
        'E1006',
        { file: canonPath, line: scanned.unclosed, col: 1, endLine: scanned.unclosed, endCol: 1 },
        `unclosed context opened at line ${scanned.unclosed}`,
      );
    }

    const lexResult = lex(scanned.code);
    if (lexResult.errors.length > 0) {
      const code = lexResult.errors[0] as 'E1001' | 'E1002' | 'E1003' | 'E1004';
      throw new DeduktDiagnosticError(
        code,
        { file: canonPath, line: 1, col: 1, endLine: 1, endCol: 1 },
        `lexical error (${code}) in '${canonPath}'`,
      );
    }

    const syntaxErrors: { line: number; col: number; msg: string }[] = [];
    class Collector extends BaseErrorListener {
      override syntaxError(_r: unknown, _s: unknown, line: number, col: number, msg: string) {
        syntaxErrors.push({ line, col: col + 1, msg });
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
      const first = syntaxErrors[0];
      throw new DeduktDiagnosticError(
        'E2001',
        { file: canonPath, line: first.line, col: first.col, endLine: first.line, endCol: first.col + 1 },
        first.msg,
      );
    }

    const ast = elaborateCore(tree, { file: canonPath, allowSurface: true });

    // [MOD-LOOK-002] & [STD-002]: `dedukt.*` namespace is reserved for the Standard Library
    const inStdlib = canonPath.startsWith(stdlibRoot + sep) || canonPath === stdlibRoot;
    if (ast.pkg === 'dedukt.core' || (ast.pkg !== null && ast.pkg.startsWith('dedukt.') && !inStdlib)) {
      throw new DeduktDiagnosticError(
        'E3001',
        ast.span,
        `[MOD-LOOK-002] package '${ast.pkg}' is reserved and cannot be declared by user code`,
      );
    }

    const localContextNames = new Set<string>();
    const usingTargets: UsingTargetRef[] = [];
    this.collectDeclsAndUsings(ast.decls, ast.script, localContextNames, usingTargets);

    const entry: ParsedFileEntry = {
      filePath: canonPath,
      rawSource,
      packageName: ast.pkg,
      ast,
      warnings,
      usingTargets,
      localContextNames,
    };
    cache.set(canonPath, entry);
    return entry;
  }

  private collectDeclsAndUsings(
    decls: readonly Decl[],
    script: readonly Stmt[],
    localContextNames: Set<string>,
    usingTargets: UsingTargetRef[],
  ): void {
    const visitDecl = (d: Decl): void => {
      if (d.kind === 'ContextDecl') {
        localContextNames.add(d.name);
        for (const m of d.members) {
          if (m.kind === 'UsingDecl' || m.kind === 'ContextDecl') {
            visitDecl(m);
          }
        }
      } else if (d.kind === 'UsingDecl') {
        const dotted = extractDottedPath(d.target);
        if (dotted) {
          usingTargets.push({
            dottedPath: dotted,
            isLocal: d.isLocal,
            span: d.target.span,
          });
        }
      }
    };
    for (const d of decls) visitDecl(d);
    for (const st of script) {
      if (st.kind === 'DeclStmt') visitDecl(st.decl);
    }
  }

  // --------------------------------------------------------------------------
  // Dependency Graph Construction & Cycle Detection
  // --------------------------------------------------------------------------

  private buildGraph(
    rootDir: string,
    canonEntry: string,
    discoveredFiles: readonly string[],
    cache: Map<string, ParsedFileEntry>,
    overlays?: ReadonlyMap<string, string>,
    stdlibRoot: string = DEFAULT_STDLIB_ROOT,
    packageRoots?: ReadonlyMap<string, string>,
  ): ModuleGraph {
    const nodes = new Map<string, ParsedFileEntry>();
    const edges: ImportEdge[] = [];
    const topoOrder: string[] = [];
    const packageFiles = new Map<string, string[]>();

    // Lazy index of declared package names across discovered `.dk` files (`[MOD-PKG-003]`)
    let declaredPkgIndex: Map<string, string[]> | null = null;
    const ensureDeclaredPkgIndex = (): Map<string, string[]> => {
      if (declaredPkgIndex !== null) return declaredPkgIndex;
      declaredPkgIndex = new Map();
      for (const f of discoveredFiles) {
        const p = this.parseAndCache(f, cache, overlays, stdlibRoot);
        if (p.packageName) {
          const list = declaredPkgIndex.get(p.packageName) ?? [];
          list.push(f);
          declaredPkgIndex.set(p.packageName, list);
        }
      }
      return declaredPkgIndex;
    };

    const resolveTargetToFiles = (
      currentFile: string,
      ref: UsingTargetRef,
      localContextNames: ReadonlySet<string>,
    ): { readonly files: string[]; readonly matchedPackageKey: string } | null => {
      const parts = ref.dottedPath.split('.');
      // If the leading identifier is a ContextDecl declared in the same file, it's a local context import
      if (localContextNames.has(parts[0])) {
        return null;
      }

      const tryPathMatchIn = (baseDir: string, segs: readonly string[]): string[] => {
        // 1. Direct file `<baseDir>/a/b/c.dk`
        const directFile = join(baseDir, ...segs) + '.dk';
        const canonDirect = this.canonicalizePath(directFile);
        if (
          (overlays && overlays.has(canonDirect)) ||
          (existsSync(directFile) && statSync(directFile).isFile())
        ) {
          return [canonDirect];
        }
        // 2. Directory `<baseDir>/a/b/c/*.dk`
        const dirPath = join(baseDir, ...segs);
        if (existsSync(dirPath) && statSync(dirPath).isDirectory()) {
          const files = readdirSync(dirPath, { withFileTypes: true })
            .filter((e) => e.isFile() && e.name.endsWith('.dk'))
            .map((e) => this.canonicalizePath(join(dirPath, e.name)))
            .sort();
          if (files.length > 0) return files;
        }
        return [];
      };

      // [STD-002] & [MOD-LOOK-001]: Resolve `dedukt.*` from bundled stdlib first
      if (parts[0] === 'dedukt') {
        const stdDirect = tryPathMatchIn(stdlibRoot, parts).filter((f) => f !== currentFile);
        if (stdDirect.length > 0) {
          return { files: stdDirect, matchedPackageKey: ref.dottedPath };
        }
        if (parts.length >= 2) {
          const stdParent = tryPathMatchIn(stdlibRoot, parts.slice(0, -1)).filter((f) => f !== currentFile);
          if (stdParent.length > 0) {
            return { files: stdParent, matchedPackageKey: parts.slice(0, -1).join('.') };
          }
        }
      }

      // [MOD-LOOK-001] & [PKG-030]: Check local `.dedukt/libs/` vendor overrides before locked cache
      const vendorDir = join(rootDir, '.dedukt', 'libs');
      if (existsSync(vendorDir)) {
        const vendDirect = tryPathMatchIn(vendorDir, parts).filter((f) => f !== currentFile);
        if (vendDirect.length > 0) {
          return { files: vendDirect, matchedPackageKey: ref.dottedPath };
        }
        if (parts.length >= 2) {
          const vendParent = tryPathMatchIn(vendorDir, parts.slice(0, -1)).filter((f) => f !== currentFile);
          if (vendParent.length > 0) {
            return { files: vendParent, matchedPackageKey: parts.slice(0, -1).join('.') };
          }
        }
      }

      // [PKG-030]: Check locked external `packageRoots` (read-only global cache, zero network access)
      if (packageRoots && packageRoots.size > 0) {
        // Match longest prefix in packageRoots (exact package name or alias)
        const findPkgRoot = (dotted: string): { root: string; rest: string[] } | null => {
          const segs = dotted.split('.');
          for (let len = segs.length; len >= 1; len--) {
            const prefix = segs.slice(0, len).join('.');
            const matchedDir = packageRoots.get(prefix);
            if (matchedDir) {
              return { root: matchedDir, rest: segs.slice(len) };
            }
          }
          return null;
        };
        const hit = findPkgRoot(ref.dottedPath);
        if (hit) {
          // Reject collision with a local project directory of the same top-level alias (`E8003`)
          const localConflict = join(rootDir, parts[0]);
          if (existsSync(localConflict) && statSync(localConflict).isDirectory() && !currentFile.startsWith(hit.root)) {
            throw new DeduktDiagnosticError(
              'E8003',
              ref.span,
              `[PKG-030] external package alias '${parts[0]}' collides with local directory '${localConflict}'`,
            );
          }
          const subFiles =
            hit.rest.length === 0
              ? this.discoverDkFiles(hit.root).filter((f) => f !== currentFile)
              : tryPathMatchIn(hit.root, hit.rest).filter((f) => f !== currentFile);
          if (subFiles.length > 0) {
            return { files: subFiles, matchedPackageKey: ref.dottedPath };
          }
          // Single-symbol import from package root (e.g., `using acme.add;`)
          if (hit.rest.length === 1) {
            const rootFiles = this.discoverDkFiles(hit.root).filter((f) => f !== currentFile);
            if (rootFiles.length > 0) {
              return { files: rootFiles, matchedPackageKey: parts.slice(0, -1).join('.') };
            }
          }
        }
      }

      const tryPathMatch = (segs: readonly string[]): string[] => {
        // 1. Direct file `<rootDir>/a/b/c.dk`
        const directFile = join(rootDir, ...segs) + '.dk';
        const canonDirect = this.canonicalizePath(directFile);
        if (
          (overlays && overlays.has(canonDirect)) ||
          (existsSync(directFile) && statSync(directFile).isFile())
        ) {
          return [canonDirect];
        }
        // 2. Directory `<rootDir>/a/b/c/*.dk`
        const dirPath = join(rootDir, ...segs);
        if (existsSync(dirPath) && statSync(dirPath).isDirectory()) {
          const files = readdirSync(dirPath, { withFileTypes: true })
            .filter((e) => e.isFile() && e.name.endsWith('.dk'))
            .map((e) => this.canonicalizePath(join(dirPath, e.name)))
            .sort();
          if (files.length > 0) return files;
        }
        return [];
      };

      // 1. Exact path match for `a.b.c` -> `a/b/c.dk` or `a/b/c/*.dk`
      const direct = tryPathMatch(parts).filter((f) => f !== currentFile);
      if (direct.length > 0) {
        return { files: direct, matchedPackageKey: ref.dottedPath };
      }

      // 2. Exact declared `package a.b.c;` match (`[MOD-PKG-003]`)
      const pkgIdx = ensureDeclaredPkgIndex();
      const byPkg = (pkgIdx.get(ref.dottedPath) ?? []).filter((f) => f !== currentFile);
      if (byPkg.length > 0) {
        return { files: byPkg, matchedPackageKey: ref.dottedPath };
      }

      // 3. Single-symbol import `using a.b.Name;`: check parent `a.b`
      if (parts.length >= 2) {
        const parentParts = parts.slice(0, -1);
        const parentKey = parentParts.join('.');
        const parentDirect = tryPathMatch(parentParts).filter((f) => f !== currentFile);
        if (parentDirect.length > 0) {
          return { files: parentDirect, matchedPackageKey: parentKey };
        }
        const parentByPkg = (pkgIdx.get(parentKey) ?? []).filter((f) => f !== currentFile);
        if (parentByPkg.length > 0) {
          return { files: parentByPkg, matchedPackageKey: parentKey };
        }
      }

      // Not found anywhere in project tree -> report missing module with exact source span!
      throw new DeduktDiagnosticError(
        'E3006',
        ref.span,
        `cannot resolve module or package '${ref.dottedPath}' under project root '${rootDir}'`,
      );
    };

    const visiting: string[] = [];
    const visited = new Set<string>();

    const dfs = (filePath: string): void => {
      if (visited.has(filePath)) return;
      const parsed = this.parseAndCache(filePath, cache, overlays, stdlibRoot);
      nodes.set(filePath, parsed);
      visiting.push(filePath);

      const visibleContextNames = new Set<string>(parsed.localContextNames);
      for (const ref of parsed.usingTargets) {
        const resolved = resolveTargetToFiles(filePath, ref, visibleContextNames);
        if (!resolved) continue;

        const existingPkgFiles = packageFiles.get(resolved.matchedPackageKey) ?? [];
        for (const targetFile of resolved.files) {
          if (!existingPkgFiles.includes(targetFile)) {
            existingPkgFiles.push(targetFile);
          }
          const cycleStart = visiting.indexOf(targetFile);
          if (cycleStart >= 0) {
            const chain = [...visiting.slice(cycleStart), targetFile]
              .map((p) => relative(rootDir, p) || basename(p))
              .join(' -> ');
            throw new DeduktDiagnosticError(
              'E3005',
              ref.span,
              `circular module dependency detected: ${chain}`,
            );
          }
          edges.push({
            fromFile: filePath,
            targetPath: ref.dottedPath,
            toFile: targetFile,
            isLocal: ref.isLocal,
            span: ref.span,
          });
          dfs(targetFile);
          const targetParsed = nodes.get(targetFile);
          if (targetParsed) {
            for (const ctxName of targetParsed.localContextNames) {
              visibleContextNames.add(ctxName);
            }
          }
        }
        packageFiles.set(resolved.matchedPackageKey, existingPkgFiles);
      }

      visiting.pop();
      visited.add(filePath);
      topoOrder.push(filePath);
    };

    dfs(canonEntry);
    return new ModuleGraph(rootDir, canonEntry, nodes, edges, topoOrder, packageFiles);
  }

  // --------------------------------------------------------------------------
  // External Module Map & Shared Package Merging
  // --------------------------------------------------------------------------

  private buildExternalModuleMap(
    rootDir: string,
    filePath: string,
    deps: readonly string[],
    graph: ModuleGraph,
    resolvedByFile: ReadonlyMap<string, ResolvedModule>,
  ): Map<string, ResolvedModule> {
    const out = new Map<string, ResolvedModule>();

    // Register each direct dependency under both its declared package name and its path key
    for (const depFile of deps) {
      const res = resolvedByFile.get(depFile);
      if (!res) continue;
      const parsed = graph.nodes.get(depFile)!;
      const pathKey = this.filePathToPackageName(rootDir, depFile);
      this.registerExternalModuleKey(out, pathKey, res);
      if (parsed.packageName && parsed.packageName !== pathKey) {
        this.registerExternalModuleKey(out, parsed.packageName, res);
      }
    }

    // Also register any multi-file package key referenced by edges from `filePath`
    for (const [pkgKey, files] of graph.packageFiles) {
      const depFiles = files.filter((f) => deps.includes(f));
      if (depFiles.length === 0) continue;
      if (depFiles.length === 1) {
        const res = resolvedByFile.get(depFiles[0]);
        if (res && !out.has(pkgKey)) {
          out.set(pkgKey, res);
        }
      } else {
        const merged = this.mergePackageResolvedModules(
          pkgKey,
          depFiles.map((f) => resolvedByFile.get(f)!).filter(Boolean),
        );
        out.set(pkgKey, merged);
      }
    }

    return out;
  }

  private registerExternalModuleKey(
    map: Map<string, ResolvedModule>,
    key: string,
    mod: ResolvedModule,
  ): void {
    const existing = map.get(key);
    if (!existing) {
      map.set(key, mod);
    } else if (existing !== mod) {
      map.set(key, this.mergePackageResolvedModules(key, [existing, mod]));
    }
  }

  /**
   * `[MOD-PKG-002]`: Merges public declarations and notation pools from multiple
   * `.dk` files belonging to the same package, detecting duplicate non-overloadable
   * public names (`E3001`).
   */
  private mergePackageResolvedModules(
    pkgName: string,
    mods: readonly ResolvedModule[],
  ): ResolvedModule {
    const first = mods[0];
    const mergedScope = new Scope('module', null);
    const mergedPool = new ScopedNotationPool(
      'module',
      { name: pkgName },
      createCoreNotationPool(),
    );
    const mergedCtxPools = new Map(first.contextNotationPools);

    for (const m of mods) {
      for (const [, entries] of m.rootScope.declared) {
        for (const entry of entries) {
          if (entry.isLocal) continue;
          mergedScope.define(entry);
        }
      }
      mergedPool.importFrom(m.notationPool, false, first.module.span);
      for (const [k, v] of m.contextNotationPools) {
        mergedCtxPools.set(k, v);
      }
    }

    return {
      ...first,
      moduleName: pkgName,
      rootScope: mergedScope,
      notationPool: mergedPool,
      contextNotationPools: mergedCtxPools,
    };
  }

  // --------------------------------------------------------------------------
  // Cross-File Surface Notation Activation
  // --------------------------------------------------------------------------

  private elaborateWithActiveNotations(
    parsed: ParsedFileEntry,
    externalModules: ReadonlyMap<string, ResolvedModule>,
  ): ModuleNode {
    if (!this.moduleHasSurfaceExprs(parsed.ast)) {
      return parsed.ast;
    }

    const pool = new ScopedNotationPool(
      'module',
      { name: parsed.packageName ?? basename(parsed.filePath, '.dk') },
      createCoreNotationPool(),
    );

    let hasExtraNotations = false;
    for (const ref of parsed.usingTargets) {
      const extMod = externalModules.get(ref.dottedPath);
      if (extMod && extMod.notationPool.getActiveEntries().length > createCoreNotationPool().getActiveEntries().length) {
        pool.importFrom(extMod.notationPool, ref.isLocal, ref.span);
        hasExtraNotations = true;
      }
    }

    for (const d of parsed.ast.decls) {
      if (d.kind === 'NotationDecl') {
        pool.addNotationDecl(d);
        hasExtraNotations = true;
      }
    }

    if (!hasExtraNotations && !this.moduleHasNestedNotations(parsed.ast) && !this.moduleHasSurfaceExprs(parsed.ast)) {
      return parsed.ast;
    }

    const surfaceElab = new SurfaceElaborator(pool, {});
    return surfaceElab.elaborateModule(parsed.ast);
  }

  private moduleHasNestedNotations(mod: ModuleNode): boolean {
    const checkStmt = (s: Stmt): boolean => {
      if (s.kind === 'DeclStmt') {
        if (s.decl.kind === 'NotationDecl') return true;
        if (s.decl.kind === 'ContextDecl') {
          return s.decl.members.some((m) =>
            m.kind === 'NotationDecl' ? true : 'expr' in m || 'init' in m || m.kind === 'DeclStmt' ? checkStmt(m as Stmt) : false,
          );
        }
        return false;
      }
      if (s.kind === 'ExprStmt') return checkExpr(s.expr);
      if (s.kind === 'ValBind' || s.kind === 'MutBind' || s.kind === 'MultiBind') return checkExpr(s.init);
      if (s.kind === 'ReturnExpr') return s.value !== null && checkExpr(s.value);
      if (s.kind === 'WhileStmt') return checkExpr(s.body);
      return false;
    };
    const checkExpr = (e: Expr): boolean => {
      if (e.kind === 'BlockExpr') return e.stmts.some(checkStmt) || checkExpr(e.result);
      if (e.kind === 'IfExpr') return checkExpr(e.thenBranch) || checkExpr(e.elseBranch);
      if (e.kind === 'LambdaExpr') return checkExpr(e.body);
      return false;
    };
    for (const d of mod.decls) {
      if (d.kind === 'NotationDecl') return true;
      if (d.kind === 'DefDecl' && checkExpr(d.init)) return true;
    }
    return mod.script.some(checkStmt);
  }

  private moduleHasSurfaceExprs(mod: ModuleNode): boolean {
    const checkExpr = (e: Expr): boolean => {
      switch (e.kind) {
        case 'CircumfixExpr':
        case 'SurfaceOpChain':
        case 'JuxtaChain':
        case 'SubscriptExpr':
        case 'SuperscriptExpr':
          return true;
        case 'BlockExpr':
          return e.stmts.some(checkStmt) || checkExpr(e.result);
        case 'IfExpr':
          return checkExpr(e.cond) || checkExpr(e.thenBranch) || checkExpr(e.elseBranch);
        case 'WhenExpr':
          return (
            (e.scrutinee !== null && checkExpr(e.scrutinee)) ||
            e.branches.some((b) => (b.guard !== null && checkExpr(b.guard)) || checkExpr(b.body))
          );
        case 'TryExpr':
          return (
            checkExpr(e.body) ||
            e.catches.some((c) => checkExpr(c.body)) ||
            (e.finallyBlock !== null && checkExpr(e.finallyBlock))
          );
        case 'LambdaExpr':
          return checkExpr(e.body);
        case 'CallExpr':
          return checkExpr(e.callee) || e.args.some((a) => checkExpr(a.value));
        case 'MemberAccess':
          return checkExpr(e.receiver);
        case 'IndexExpr':
          return checkExpr(e.receiver) || e.indices.some(checkExpr);
        case 'TupleExpr':
          return e.elements.some(checkExpr);
        case 'ReturnExpr':
          return e.value !== null && checkExpr(e.value);
        case 'ThrowExpr':
          return checkExpr(e.value);
        default:
          return false;
      }
    };
    const checkStmt = (s: Stmt): boolean => {
      switch (s.kind) {
        case 'ValBind':
        case 'MutBind':
        case 'MultiBind':
          return checkExpr(s.init);
        case 'ExprStmt':
          return checkExpr(s.expr);
        case 'AssignStmt':
          return checkExpr(s.value);
        case 'WhileStmt':
          return checkExpr(s.cond) || checkExpr(s.body);
        case 'ReturnExpr':
          return s.value !== null && checkExpr(s.value);
        case 'ThrowExpr':
          return checkExpr(s.value);
        case 'DeclStmt':
          return checkDecl(s.decl);
      }
    };
    const checkDecl = (d: Decl): boolean => {
      if (d.kind === 'DefDecl') return checkExpr(d.init);
      if (d.kind === 'ContextDecl') {
        return d.members.some((m) =>
          m.kind === 'DefDecl' || m.kind === 'ContextDecl' ? checkDecl(m) : false,
        );
      }
      return false;
    };
    return mod.decls.some(checkDecl) || mod.script.some(checkStmt);
  }
}
