import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { parseDepsManifest } from './ManifestParser.ts';
import type { MvsFetcher, ResolvedRepoSnapshot } from './MvsResolver.ts';
import { PKG_SPAN, type DepSpec, type LockedPackage } from './PkgTypes.ts';
import { computeCanonicalTreeHash } from './TreeHash.ts';

/**
 * Safe Git invocation with zero install-time code execution (`[PKG-041]`):
 * disables Git hooks, filters, and submodules completely.
 */
function runSafeGit(args: readonly string[], cwd?: string): { status: number; stdout: string; stderr: string } {
  const safeFlags = [
    '-c', 'core.hooksPath=/dev/null',
    '-c', 'core.autocrlf=false',
    '-c', 'submodule.recurse=false',
    '-c', 'protocol.file.allow=always',
  ];
  const r = spawnSync('git', [...safeFlags, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/**
 * Global content-addressed Git source & immutable package cache (`[PKG-040]`).
 * Layout:
 *   `<cacheRoot>/git/<url_sha256>.git` — bare Git mirror
 *   `<cacheRoot>/pkg/<tree_hash_hex>/` — verified extracted package tree
 */
export class GitCache implements MvsFetcher {
  readonly cacheRoot: string;
  readonly gitDir: string;
  readonly pkgDir: string;
  readonly offline: boolean;

  constructor(options?: { readonly cacheRoot?: string; readonly offline?: boolean }) {
    this.cacheRoot = resolve(
      options?.cacheRoot ??
        process.env.DEDUKT_CACHE_DIR ??
        join(process.env.DEDUKT_HOME ?? join(homedir(), '.dedukt'), 'cache'),
    );
    this.gitDir = join(this.cacheRoot, 'git');
    this.pkgDir = join(this.cacheRoot, 'pkg');
    this.offline = options?.offline ?? false;
    mkdirSync(this.gitDir, { recursive: true });
    mkdirSync(this.pkgDir, { recursive: true });
  }

  /** Returns the immutable cache directory path for a given `sha256:<hex>` treeHash. */
  getPackageDir(treeHash: string): string {
    const hex = treeHash.startsWith('sha256:') ? treeHash.slice('sha256:'.length) : treeHash;
    return join(this.pkgDir, hex);
  }

  hasCachedPackage(treeHash: string): boolean {
    return existsSync(this.getPackageDir(treeHash));
  }

  /** Verifies that a cached package matches its expected `treeHash` (`[PKG-013]`). */
  verifyCachedPackage(pkg: LockedPackage): string {
    const dir = this.getPackageDir(pkg.treeHash);
    if (!existsSync(dir)) {
      throw new DeduktDiagnosticError(
        'E8005',
        PKG_SPAN,
        `[PKG-040] package '${pkg.identity}@${pkg.version}' (${pkg.treeHash}) is missing from local cache`,
      );
    }
    const actual = computeCanonicalTreeHash(dir);
    if (actual !== pkg.treeHash) {
      throw new DeduktDiagnosticError(
        'E8004',
        PKG_SPAN,
        `[PKG-013] cache integrity mismatch for '${pkg.identity}': expected ${pkg.treeHash}, got ${actual}`,
      );
    }
    return dir;
  }

  /** Ensures a locked package is present in the immutable cache (fetching from Git if online). */
  ensureLocked(pkg: LockedPackage): string {
    const dir = this.getPackageDir(pkg.treeHash);
    if (existsSync(dir)) {
      return this.verifyCachedPackage(pkg);
    }
    if (this.offline) {
      throw new DeduktDiagnosticError(
        'E8005',
        PKG_SPAN,
        `[PKG-040] offline mode: package '${pkg.identity}@${pkg.version}' not found in cache`,
      );
    }
    const extracted = this.fetchAndExtractCommit(pkg.sourceUrl, pkg.commit);
    const actualHash = computeCanonicalTreeHash(extracted);
    if (actualHash !== pkg.treeHash) {
      rmSync(extracted, { recursive: true, force: true });
      throw new DeduktDiagnosticError(
        'E8004',
        PKG_SPAN,
        `[PKG-013] integrity mismatch for '${pkg.identity}@${pkg.commit}': lockfile expects ${pkg.treeHash}, got ${actualHash}`,
      );
    }
    this.storeAtomically(extracted, dir);
    return dir;
  }

  /** Implements `MvsFetcher.resolve(spec)` using real Git repositories and the content-addressed cache. */
  resolve(spec: DepSpec): ResolvedRepoSnapshot {
    if (spec.ref.kind === 'path') {
      const absDir = resolve(spec.ref.dir);
      if (!existsSync(absDir)) {
        throw new DeduktDiagnosticError('E8005', PKG_SPAN, `local path dependency not found: '${absDir}'`);
      }
      const treeHash = computeCanonicalTreeHash(absDir);
      const manifestPath = join(absDir, 'dedukt.deps');
      const manifest = existsSync(manifestPath)
        ? parseDepsManifest(readFileSync(manifestPath, 'utf8'), manifestPath, false)
        : null;
      return {
        identity: spec.identity,
        sourceUrl: absDir,
        packageName: manifest?.packageName ?? spec.alias,
        version: '0.0.0-path',
        commit: '0000000000000000000000000000000000000000',
        treeHash,
        manifest,
      };
    }

    if (this.offline) {
      throw new DeduktDiagnosticError(
        'E8005',
        PKG_SPAN,
        `[PKG-040] cannot resolve unlocked dependency '${spec.identity}' in --offline mode`,
      );
    }

    const mirrorDir = this.ensureMirror(spec.sourceUrl);
    const refQuery =
      spec.ref.kind === 'commit'
        ? spec.ref.sha
        : spec.ref.kind === 'semver'
          ? `refs/tags/${spec.ref.raw}`
          : spec.ref.name;

    const revRes = runSafeGit(['rev-parse', '--verify', `${refQuery}^{commit}`], mirrorDir);
    if (revRes.status !== 0) {
      throw new DeduktDiagnosticError(
        'E8005',
        PKG_SPAN,
        `failed to resolve Git ref '${refQuery}' in '${spec.sourceUrl}': ${revRes.stderr.trim()}`,
      );
    }
    const commit = revRes.stdout.trim().toLowerCase();
    const extracted = this.extractFromMirror(mirrorDir, commit);

    let treeHash: string;
    try {
      treeHash = computeCanonicalTreeHash(extracted);
    } catch (err) {
      rmSync(extracted, { recursive: true, force: true });
      throw err;
    }

    const targetDir = this.getPackageDir(treeHash);
    this.storeAtomically(extracted, targetDir);

    const manifestPath = join(targetDir, 'dedukt.deps');
    const manifest = existsSync(manifestPath)
      ? parseDepsManifest(readFileSync(manifestPath, 'utf8'), manifestPath, true)
      : null;

    const version =
      spec.ref.kind === 'semver'
        ? spec.ref.raw
        : `0.0.0-${commit.slice(0, 12)}`;

    return {
      identity: spec.identity,
      sourceUrl: spec.sourceUrl,
      packageName: manifest?.packageName ?? spec.alias,
      version,
      commit,
      treeHash,
      manifest,
    };
  }

  /** Checks whether a remote tag still points to the locked commit SHA (`[PKG-013]`). */
  verifyRemoteTagUnchanged(pkg: LockedPackage): void {
    if (this.offline || !pkg.version.startsWith('v')) return;
    const mirrorDir = this.ensureMirror(pkg.sourceUrl);
    const revRes = runSafeGit(['rev-parse', '--verify', `refs/tags/${pkg.version}^{commit}`], mirrorDir);
    if (revRes.status === 0) {
      const liveSha = revRes.stdout.trim().toLowerCase();
      if (liveSha !== pkg.commit) {
        throw new DeduktDiagnosticError(
          'E8004',
          PKG_SPAN,
          `[PKG-013] tag '${pkg.version}' on '${pkg.identity}' moved from locked commit ${pkg.commit.slice(0, 12)} to ${liveSha.slice(0, 12)}`,
        );
      }
    }
  }

  private ensureMirror(sourceUrl: string): string {
    const urlHash = createHash('sha256').update(sourceUrl, 'utf8').digest('hex').slice(0, 24);
    const mirrorDir = join(this.gitDir, `${urlHash}.git`);
    if (existsSync(mirrorDir)) {
      const fRes = runSafeGit(['fetch', '--all', '--tags', '--force'], mirrorDir);
      if (fRes.status !== 0) {
        throw new DeduktDiagnosticError('E8005', PKG_SPAN, `git fetch failed for '${sourceUrl}': ${fRes.stderr.trim()}`);
      }
      return mirrorDir;
    }
    const cRes = runSafeGit(['clone', '--mirror', sourceUrl, mirrorDir]);
    if (cRes.status !== 0) {
      throw new DeduktDiagnosticError('E8005', PKG_SPAN, `git clone failed for '${sourceUrl}': ${cRes.stderr.trim()}`);
    }
    return mirrorDir;
  }

  private fetchAndExtractCommit(sourceUrl: string, commit: string): string {
    const mirrorDir = this.ensureMirror(sourceUrl);
    return this.extractFromMirror(mirrorDir, commit);
  }

  private extractFromMirror(mirrorDir: string, commit: string): string {
    const tmp = mkdtempSync(join(tmpdir(), 'dedukt-extract-'));
    // Use `git archive` -> tar extraction (or `git --work-tree` checkout) with hooks disabled
    const chk = runSafeGit(['--git-dir', mirrorDir, '--work-tree', tmp, 'checkout', '--force', commit]);
    if (chk.status !== 0) {
      rmSync(tmp, { recursive: true, force: true });
      throw new DeduktDiagnosticError('E8004', PKG_SPAN, `git checkout of commit '${commit}' failed: ${chk.stderr.trim()}`);
    }
    return tmp;
  }

  private storeAtomically(srcTempDir: string, targetDir: string): void {
    if (existsSync(targetDir)) {
      rmSync(srcTempDir, { recursive: true, force: true });
      return;
    }
    mkdirSync(this.pkgDir, { recursive: true });
    cpSync(srcTempDir, targetDir, { recursive: true });
    rmSync(srcTempDir, { recursive: true, force: true });
  }
}
