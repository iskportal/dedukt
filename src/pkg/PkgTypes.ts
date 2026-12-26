import type { SourceSpan } from '../diagnostics/index.ts';

export const PKG_SPAN: SourceSpan = { line: 1, col: 1, endLine: 1, endCol: 1, file: 'dedukt.deps' };

export interface SemVer {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
}

export type VersionRef =
  | { readonly kind: 'semver'; readonly version: SemVer; readonly raw: string }
  | { readonly kind: 'commit'; readonly sha: string }
  | { readonly kind: 'branch'; readonly name: string }
  | { readonly kind: 'path'; readonly dir: string };

export interface DepSpec {
  readonly alias: string;
  /** Canonical identity without ref, e.g. `github.com/owner/repo` or `github.com/owner/repo/v2` or `file:///...`. */
  readonly identity: string;
  /** Cloneable Git URL (or local path when `ref.kind === 'path'`). */
  readonly sourceUrl: string;
  /** Major version suffix (`/v2`, `/v3`) or 1 by default. */
  readonly majorSlot: number;
  readonly ref: VersionRef;
}

export interface FfiArtifactSpec {
  readonly target: string;
  readonly url: string;
  readonly sha256: string;
}

export interface DepsManifest {
  readonly formatVersion: number;
  readonly minDedukt?: string;
  readonly packageName?: string;
  readonly deps: ReadonlyMap<string, DepSpec>;
  /** Root-only `replace` overrides: canonical identity -> replacement locator string. */
  readonly replace: ReadonlyMap<string, string>;
  /** Root-only explicit FFI consent list of package identities/aliases (`[PKG-042]`). */
  readonly allowFfi: readonly string[];
  readonly ffiArtifacts: readonly FfiArtifactSpec[];
}

export interface LockedDepEdge {
  readonly alias: string;
  readonly identity: string;
  readonly commit: string;
}

export interface LockedPackage {
  readonly identity: string;
  readonly alias: string;
  readonly sourceUrl: string;
  readonly packageName: string;
  readonly majorSlot: number;
  readonly version: string;
  readonly commit: string;
  readonly treeHash: string;
  readonly deps: readonly LockedDepEdge[];
  readonly ffiArtifacts: readonly FfiArtifactSpec[];
}

export interface Lockfile {
  readonly lockVersion: number;
  readonly packages: readonly LockedPackage[];
}

export function parseSemVer(raw: string): SemVer | null {
  const m = raw.trim().match(/^v?(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

export function formatSemVer(v: SemVer): string {
  return `v${v.major}.${v.minor}.${v.patch}`;
}

export function compareSemVer(a: SemVer, b: SemVer): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  return a.patch - b.patch;
}

/**
 * Parses a decentralized package locator:
 * - `github.com/owner/repo@v1.2.3`
 * - `github.com/owner/repo/v2@v2.0.1`
 * - `github.com/owner/repo@sha:<40-hex>`
 * - `git+https://host/org/repo.git@v1.0.0`
 * - `git+file:///path/to/repo.git@v1.0.0`
 * - `path:../sibling`
 */
export function parseLocator(alias: string, locator: string): DepSpec {
  const trimmed = locator.trim();
  if (trimmed.startsWith('path:')) {
    const dir = trimmed.slice('path:'.length);
    return {
      alias,
      identity: `path:${dir}`,
      sourceUrl: dir,
      majorSlot: 1,
      ref: { kind: 'path', dir },
    };
  }

  const atIdx = trimmed.lastIndexOf('@');
  const rawBase = atIdx > 0 ? trimmed.slice(0, atIdx) : trimmed;
  const rawRef = atIdx > 0 ? trimmed.slice(atIdx + 1) : 'main';

  let identity = rawBase;
  let sourceUrl = rawBase;
  let majorSlot = 1;

  if (rawBase.startsWith('git+')) {
    sourceUrl = rawBase.slice('git+'.length);
    identity = sourceUrl.replace(/\.git$/, '');
  } else if (/^[A-Za-z0-9.-]+\/[^/]+\/[^/]+/.test(rawBase)) {
    const vMatch = rawBase.match(/^(.*)\/v(\d+)$/);
    if (vMatch && Number(vMatch[2]) >= 2) {
      majorSlot = Number(vMatch[2]);
      sourceUrl = `https://${vMatch[1]}.git`;
      identity = rawBase;
    } else {
      sourceUrl = `https://${rawBase}.git`;
      identity = rawBase;
    }
  } else {
    const vMatch = rawBase.match(/^(.*)\/v(\d+)$/);
    if (vMatch && Number(vMatch[2]) >= 2) {
      majorSlot = Number(vMatch[2]);
      sourceUrl = vMatch[1];
      identity = rawBase;
    }
  }

  let ref: VersionRef;
  if (rawRef.startsWith('sha:')) {
    ref = { kind: 'commit', sha: rawRef.slice(4).toLowerCase() };
  } else if (/^[0-9a-fA-F]{40}$/.test(rawRef)) {
    ref = { kind: 'commit', sha: rawRef.toLowerCase() };
  } else {
    const sv = parseSemVer(rawRef);
    if (sv) {
      ref = { kind: 'semver', version: sv, raw: formatSemVer(sv) };
      if (sv.major >= 2) majorSlot = sv.major;
    } else {
      ref = { kind: 'branch', name: rawRef };
    }
  }

  return { alias, identity, sourceUrl, majorSlot, ref };
}
