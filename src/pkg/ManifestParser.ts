import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import {
  PKG_SPAN,
  parseLocator,
  type DepSpec,
  type DepsManifest,
  type FfiArtifactSpec,
  type Lockfile,
  type LockedPackage,
} from './PkgTypes.ts';

function unquote(v: string): string {
  const s = v.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

/**
 * Pure, declarative parser for `dedukt.deps` (`[PKG-002]`, zero code evaluation).
 * Rejects reserved `dedukt.*` package names and dependency aliases (`E8001`).
 */
export function parseDepsManifest(raw: string, filePath = 'dedukt.deps', isTransitive = false): DepsManifest {
  const span = { ...PKG_SPAN, file: filePath };
  let formatVersion = 1;
  let minDedukt: string | undefined;
  let packageName: string | undefined;
  const deps = new Map<string, DepSpec>();
  const replace = new Map<string, string>();
  const allowFfi: string[] = [];
  const ffiArtifacts: FfiArtifactSpec[] = [];

  let section: 'root' | 'deps' | 'replace' | 'ffi' = 'root';
  const lines = raw.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/#.*$/, '').trim();
    if (!line) continue;

    if (line === '[deps]') { section = 'deps'; continue; }
    if (line === '[replace]') { section = 'replace'; continue; }
    if (line === '[ffi]') { section = 'ffi'; continue; }

    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = unquote(line.slice(0, eq).trim());
    const rawVal = line.slice(eq + 1).trim();
    const val = unquote(rawVal);

    if (section === 'root') {
      if (key === 'format') formatVersion = Number(val) || 1;
      else if (key === 'dedukt') minDedukt = val;
      else if (key === 'package') {
        if (val === 'dedukt' || val.startsWith('dedukt.')) {
          throw new DeduktDiagnosticError(
            'E8001',
            { ...span, line: i + 1 },
            `[STD-002] package '${val}' is in the reserved 'dedukt.*' namespace`,
          );
        }
        packageName = val;
      } else if (key === 'allow_ffi') {
        const inner =
          rawVal.startsWith('[') && rawVal.endsWith(']')
            ? rawVal.slice(1, -1)
            : val;
        for (const item of inner.split(',').map((s) => unquote(s.trim())).filter(Boolean)) {
          allowFfi.push(item);
        }
      }
    } else if (section === 'deps') {
      if (key === 'dedukt' || key.startsWith('dedukt.')) {
        throw new DeduktDiagnosticError(
          'E8001',
          { ...span, line: i + 1 },
          `[STD-002] dependency alias '${key}' cannot shadow the reserved 'dedukt.*' namespace`,
        );
      }
      const spec = parseLocator(key, val);
      if (isTransitive && spec.ref.kind === 'path') {
        throw new DeduktDiagnosticError(
          'E8006',
          { ...span, line: i + 1 },
          `[PKG-002] transitive package '${filePath}' cannot declare path: dependency '${key}'`,
        );
      }
      deps.set(key, spec);
    } else if (section === 'replace') {
      replace.set(key, val);
    } else if (section === 'ffi') {
      // format: target = "url|sha256"
      const parts = val.split('|');
      if (parts.length === 2) {
        ffiArtifacts.push({ target: key, url: parts[0].trim(), sha256: parts[1].trim() });
      }
    }
  }

  return { formatVersion, minDedukt, packageName, deps, replace, allowFfi, ffiArtifacts };
}

/** Canonical deterministic serializer for `dedukt.deps`. */
export function formatDepsManifest(m: DepsManifest): string {
  const lines: string[] = [`format = ${m.formatVersion}`];
  if (m.packageName) lines.push(`package = "${m.packageName}"`);
  if (m.minDedukt) lines.push(`dedukt = "${m.minDedukt}"`);
  if (m.allowFfi.length > 0) lines.push(`allow_ffi = "${[...m.allowFfi].sort().join(', ')}"`);

  if (m.deps.size > 0) {
    lines.push('', '[deps]');
    for (const [alias, spec] of [...m.deps.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      let loc: string;
      if (spec.ref.kind === 'path') {
        loc = `path:${spec.ref.dir}`;
      } else {
        const refStr =
          spec.ref.kind === 'commit'
            ? `sha:${spec.ref.sha}`
            : spec.ref.kind === 'semver'
              ? spec.ref.raw
              : spec.ref.name;
        const base = spec.sourceUrl.startsWith('file://') || spec.sourceUrl.startsWith('http')
          ? (spec.identity.startsWith('github.com/') ? spec.identity : `git+${spec.sourceUrl}`)
          : spec.identity;
        loc = `${base}@${refStr}`;
      }
      lines.push(`${alias} = "${loc}"`);
    }
  }

  if (m.replace.size > 0) {
    lines.push('', '[replace]');
    for (const [k, v] of [...m.replace.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      lines.push(`"${k}" = "${v}"`);
    }
  }

  if (m.ffiArtifacts.length > 0) {
    lines.push('', '[ffi]');
    for (const a of m.ffiArtifacts) {
      lines.push(`${a.target} = "${a.url}|${a.sha256}"`);
    }
  }

  return lines.join('\n') + '\n';
}

/** Canonical deterministic JSON serializer for `dedukt.lock` (`[PKG-003]`). */
export function formatLockfile(lock: Lockfile): string {
  const sortedPackages = [...lock.packages]
    .map((p) => ({
      identity: p.identity,
      alias: p.alias,
      sourceUrl: p.sourceUrl,
      packageName: p.packageName,
      majorSlot: p.majorSlot,
      version: p.version,
      commit: p.commit,
      treeHash: p.treeHash,
      deps: [...p.deps].sort((a, b) => a.identity.localeCompare(b.identity)),
      ffiArtifacts: [...p.ffiArtifacts].sort((a, b) => a.target.localeCompare(b.target)),
    }))
    .sort((a, b) =>
      a.identity !== b.identity ? a.identity.localeCompare(b.identity) : a.majorSlot - b.majorSlot,
    );
  return JSON.stringify({ lockVersion: lock.lockVersion, packages: sortedPackages }, null, 2) + '\n';
}

export function parseLockfile(raw: string, filePath = 'dedukt.lock'): Lockfile {
  try {
    const parsed = JSON.parse(raw) as { lockVersion?: number; packages?: LockedPackage[] };
    if (!parsed || typeof parsed.lockVersion !== 'number' || !Array.isArray(parsed.packages)) {
      throw new Error('missing lockVersion or packages array');
    }
    return { lockVersion: parsed.lockVersion, packages: parsed.packages };
  } catch (err) {
    throw new DeduktDiagnosticError(
      'E8004',
      { ...PKG_SPAN, file: filePath },
      `malformed dedukt.lock: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}
