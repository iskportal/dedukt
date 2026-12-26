import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { GitCache } from './GitCache.ts';
import { formatDepsManifest, formatLockfile, parseDepsManifest, parseLockfile } from './ManifestParser.ts';
import { resolveMvs } from './MvsResolver.ts';
import { PKG_SPAN, parseLocator, type DepsManifest, type Lockfile } from './PkgTypes.ts';

export interface PkgInstallOptions {
  readonly cacheRoot?: string;
  readonly offline?: boolean;
  readonly locked?: boolean;
}

export interface PkgAuditReport {
  readonly packagesScanned: number;
  readonly ffiFindings: readonly { readonly identity: string; readonly file: string; readonly consented: boolean }[];
  readonly axiomFindings: readonly { readonly identity: string; readonly file: string }[];
  readonly unconsentedFfiCount: number;
}

/**
 * High-level decentralized package manager (`dedukt pkg`).
 */
export class PkgManager {
  readonly projectRoot: string;
  readonly cache: GitCache;

  constructor(projectRoot: string, options?: { readonly cacheRoot?: string; readonly offline?: boolean }) {
    this.projectRoot = resolve(projectRoot);
    this.cache = new GitCache(options);
  }

  get depsPath(): string {
    return join(this.projectRoot, 'dedukt.deps');
  }

  get lockPath(): string {
    return join(this.projectRoot, 'dedukt.lock');
  }

  /** Creates a minimal declarative `dedukt.deps` file (`dedukt pkg init`). */
  init(packageName?: string): string {
    if (existsSync(this.depsPath)) {
      return this.depsPath;
    }
    const manifest: DepsManifest = {
      formatVersion: 1,
      minDedukt: '>= 0.9.5',
      packageName,
      deps: new Map(),
      replace: new Map(),
      allowFfi: [],
      ffiArtifacts: [],
    };
    writeFileSync(this.depsPath, formatDepsManifest(manifest), 'utf8');
    return this.depsPath;
  }

  /** Adds a dependency entry to `dedukt.deps` (`dedukt pkg add <alias> <locator>`). */
  add(alias: string, locator: string): DepsManifest {
    const manifest = existsSync(this.depsPath)
      ? parseDepsManifest(readFileSync(this.depsPath, 'utf8'), this.depsPath)
      : {
          formatVersion: 1,
          minDedukt: '>= 0.9.5',
          deps: new Map(),
          replace: new Map(),
          allowFfi: [],
          ffiArtifacts: [],
        };
    const nextDeps = new Map(manifest.deps);
    nextDeps.set(alias, parseLocator(alias, locator));
    const updated: DepsManifest = { ...manifest, deps: nextDeps };
    writeFileSync(this.depsPath, formatDepsManifest(updated), 'utf8');
    return updated;
  }

  /** Removes a dependency alias from `dedukt.deps` (`dedukt pkg remove <alias>`). */
  remove(alias: string): DepsManifest {
    if (!existsSync(this.depsPath)) {
      throw new DeduktDiagnosticError('E8005', PKG_SPAN, `no dedukt.deps found in '${this.projectRoot}'`);
    }
    const manifest = parseDepsManifest(readFileSync(this.depsPath, 'utf8'), this.depsPath);
    const nextDeps = new Map(manifest.deps);
    nextDeps.delete(alias);
    const updated: DepsManifest = { ...manifest, deps: nextDeps };
    writeFileSync(this.depsPath, formatDepsManifest(updated), 'utf8');
    return updated;
  }

  /**
   * Resolves dependencies via MVS, caches verified trees, and writes/verifies `dedukt.lock`.
   * - `--offline`: verifies and uses existing `dedukt.lock` strictly from local cache (`E8005` if missing).
   * - `--locked`: fails with `E8005` if `dedukt.lock` is missing or would change.
   */
  install(options?: { readonly locked?: boolean }): Lockfile {
    if (!existsSync(this.depsPath)) {
      throw new DeduktDiagnosticError('E8005', PKG_SPAN, `no dedukt.deps found in '${this.projectRoot}'`);
    }
    const manifest = parseDepsManifest(readFileSync(this.depsPath, 'utf8'), this.depsPath);
    const hasLock = existsSync(this.lockPath);

    if (this.cache.offline) {
      if (!hasLock) {
        throw new DeduktDiagnosticError(
          'E8005',
          PKG_SPAN,
          `[PKG-040] --offline install requires an existing dedukt.lock`,
        );
      }
      const lock = parseLockfile(readFileSync(this.lockPath, 'utf8'), this.lockPath);
      for (const pkg of lock.packages) {
        this.cache.ensureLocked(pkg);
      }
      return lock;
    }

    const resolved = resolveMvs(manifest, this.cache);
    const formatted = formatLockfile(resolved);

    if (options?.locked) {
      if (!hasLock) {
        throw new DeduktDiagnosticError('E8005', PKG_SPAN, `--locked install failed: dedukt.lock does not exist`);
      }
      const existingRaw = readFileSync(this.lockPath, 'utf8');
      if (existingRaw !== formatted) {
        throw new DeduktDiagnosticError(
          'E8005',
          PKG_SPAN,
          `--locked install failed: dedukt.lock is out of date with dedukt.deps`,
        );
      }
    }

    for (const pkg of resolved.packages) {
      if (pkg.version !== '0.0.0-path') {
        this.cache.ensureLocked(pkg);
      }
    }

    writeFileSync(this.lockPath, formatted, 'utf8');
    return resolved;
  }

  /** Verifies all locked packages against their canonical `tree_hash` and (if online) remote tags (`[PKG-013]`). */
  verify(checkRemoteTags = false): Lockfile {
    if (!existsSync(this.lockPath)) {
      throw new DeduktDiagnosticError('E8005', PKG_SPAN, `no dedukt.lock found in '${this.projectRoot}'`);
    }
    const lock = parseLockfile(readFileSync(this.lockPath, 'utf8'), this.lockPath);
    for (const pkg of lock.packages) {
      if (pkg.version === '0.0.0-path') continue;
      this.cache.verifyCachedPackage(pkg);
      if (checkRemoteTags) {
        this.cache.verifyRemoteTagUnchanged(pkg);
      }
    }
    return lock;
  }

  /** Copies verified cached packages into `<projectRoot>/.dedukt/libs/<packageName>/` (`dedukt pkg vendor`). */
  vendor(): readonly string[] {
    const lock = this.verify(false);
    const vendorRoot = join(this.projectRoot, '.dedukt', 'libs');
    rmSync(vendorRoot, { recursive: true, force: true });
    mkdirSync(vendorRoot, { recursive: true });
    const paths: string[] = [];
    for (const pkg of lock.packages) {
      const srcDir = pkg.version === '0.0.0-path' ? pkg.sourceUrl : this.cache.getPackageDir(pkg.treeHash);
      const destDir = join(vendorRoot, pkg.packageName.replace(/\./g, '/'));
      mkdirSync(destDir, { recursive: true });
      cpSync(srcDir, destDir, { recursive: true });
      paths.push(destDir);
    }
    return paths;
  }

  /** Renders a deterministic human-readable dependency tree (`dedukt pkg tree`). */
  tree(): string {
    if (!existsSync(this.lockPath)) return '(no dedukt.lock)\n';
    const lock = parseLockfile(readFileSync(this.lockPath, 'utf8'), this.lockPath);
    const lines: string[] = [`project (${this.projectRoot})`];
    for (const pkg of lock.packages) {
      lines.push(`├── ${pkg.packageName} (${pkg.identity}@${pkg.version} ${pkg.commit.slice(0, 10)})`);
      for (const d of pkg.deps) {
        lines.push(`│   └── ${d.alias} -> ${d.identity}@${d.commit.slice(0, 10)}`);
      }
    }
    return lines.join('\n') + '\n';
  }

  /**
   * Security & Trust Audit (`[PKG-042]`, `[PKG-043]`):
   * Scans all locked transitive `.dk` files for `@extern` FFI declarations and `axiom` declarations,
   * checking root `allow_ffi` consent (`E8007` if `strictFfiConsent` is enabled).
   */
  audit(strictFfiConsent = false): PkgAuditReport {
    const lock = this.verify(false);
    const manifest = existsSync(this.depsPath)
      ? parseDepsManifest(readFileSync(this.depsPath, 'utf8'), this.depsPath)
      : null;
    const consented = new Set(manifest?.allowFfi ?? []);
    const ffiFindings: { identity: string; file: string; consented: boolean }[] = [];
    const axiomFindings: { identity: string; file: string }[] = [];

    const scanDir = (dir: string, identity: string, pkgName: string, alias: string): void => {
      if (!existsSync(dir)) return;
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, ent.name);
        if (ent.isDirectory()) {
          if (ent.name !== '.git') scanDir(full, identity, pkgName, alias);
        } else if (ent.isFile() && ent.name.endsWith('.dk')) {
          const src = readFileSync(full, 'utf8');
          if (src.includes('@extern')) {
            const isOk = consented.has(identity) || consented.has(pkgName) || consented.has(alias);
            ffiFindings.push({ identity, file: ent.name, consented: isOk });
          }
          if (/\baxiom\b/.test(src)) {
            axiomFindings.push({ identity, file: ent.name });
          }
        }
      }
    };

    for (const pkg of lock.packages) {
      const dir = pkg.version === '0.0.0-path' ? pkg.sourceUrl : this.cache.getPackageDir(pkg.treeHash);
      scanDir(dir, pkg.identity, pkg.packageName, pkg.alias);
    }

    const unconsentedFfiCount = ffiFindings.filter((f) => !f.consented).length;
    if (strictFfiConsent && unconsentedFfiCount > 0) {
      const first = ffiFindings.find((f) => !f.consented)!;
      throw new DeduktDiagnosticError(
        'E8007',
        PKG_SPAN,
        `[PKG-042] package '${first.identity}' uses @extern FFI in '${first.file}' without root allow_ffi consent in dedukt.deps`,
      );
    }

    return {
      packagesScanned: lock.packages.length,
      ffiFindings,
      axiomFindings,
      unconsentedFfiCount,
    };
  }

  /**
   * Builds the read-only `packageRoots` map (`packageName/alias -> verified cache dir`)
   * passed into `ModuleLoader` (`[PKG-030]`), performing zero network access.
   */
  buildPackageRoots(): ReadonlyMap<string, string> {
    const map = new Map<string, string>();
    if (!existsSync(this.lockPath)) return map;
    const lock = parseLockfile(readFileSync(this.lockPath, 'utf8'), this.lockPath);
    for (const pkg of lock.packages) {
      const dir = pkg.version === '0.0.0-path' ? pkg.sourceUrl : this.cache.verifyCachedPackage(pkg);
      map.set(pkg.packageName, dir);
      if (pkg.alias && pkg.alias !== pkg.packageName) {
        map.set(pkg.alias, dir);
      }
    }
    return map;
  }
}
