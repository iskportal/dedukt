import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import {
  PKG_SPAN,
  compareSemVer,
  formatSemVer,
  parseLocator,
  type DepSpec,
  type DepsManifest,
  type FfiArtifactSpec,
  type LockedDepEdge,
  type LockedPackage,
  type Lockfile,
  type SemVer,
} from './PkgTypes.ts';

export interface ResolvedRepoSnapshot {
  readonly identity: string;
  readonly sourceUrl: string;
  readonly packageName: string;
  readonly version: string;
  readonly commit: string;
  readonly treeHash: string;
  readonly manifest: DepsManifest | null;
}

/**
 * Abstract fetcher interface for MVS resolution (backed by `GitCache` in production
 * and in-memory fixtures in deterministic unit tests).
 */
export interface MvsFetcher {
  resolve(spec: DepSpec): ResolvedRepoSnapshot;
}

interface SelectedNode {
  identity: string;
  alias: string;
  majorSlot: number;
  semver: SemVer | null;
  commit: string;
  snapshot: ResolvedRepoSnapshot;
  edges: LockedDepEdge[];
}

/**
 * Deterministic Minimal Version Selection (MVS) dependency resolver (`[PKG-020]`–`[PKG-022]`):
 * - For each `(identity, majorSlot)`, selects the maximum of all declared minimum SemVer versions.
 * - Distinct major versions (`/v2`, `/v3`) have distinct identities and coexist cleanly.
 * - Incompatible `v0.x` minor versions or incomparable commit pins raise `E8002` unless overridden by root `replace`.
 * - Rejects cyclic package dependencies (`E3005`) and transitive `path:` dependencies (`E8006`).
 */
export function resolveMvs(root: DepsManifest, fetcher: MvsFetcher): Lockfile {
  const applyReplace = (spec: DepSpec): DepSpec => {
    const rep = root.replace.get(spec.identity);
    if (!rep) return spec;
    return parseLocator(spec.alias, rep);
  };

  const selected = new Map<string, SelectedNode>();
  const visiting = new Set<string>();

  const slotKey = (identity: string, majorSlot: number): string => `${identity}#v${majorSlot}`;

  const visit = (rawSpec: DepSpec, isRootEdge: boolean): SelectedNode => {
    const spec = applyReplace(rawSpec);
    if (!isRootEdge && spec.ref.kind === 'path') {
      throw new DeduktDiagnosticError(
        'E8006',
        PKG_SPAN,
        `[PKG-002] disallowed transitive path: dependency '${spec.identity}'`,
      );
    }

    const key = slotKey(spec.identity, spec.majorSlot);
    if (visiting.has(key)) {
      throw new DeduktDiagnosticError(
        'E3005',
        PKG_SPAN,
        `[MOD-CYC-002] cyclic package dependency involving '${spec.identity}'`,
      );
    }

    const existing = selected.get(key);
    const reqSemver = spec.ref.kind === 'semver' ? spec.ref.version : null;

    if (existing) {
      // Check compatibility & MVS upgrade rule
      if (existing.semver && reqSemver) {
        // [PKG-022]: v0.x carries no minor compatibility promise
        if (existing.semver.major === 0 && reqSemver.major === 0 && existing.semver.minor !== reqSemver.minor) {
          throw new DeduktDiagnosticError(
            'E8002',
            PKG_SPAN,
            `[PKG-022] irreconcilable pre-1.0 versions for '${spec.identity}': ${formatSemVer(existing.semver)} vs ${formatSemVer(reqSemver)} (use [replace] in dedukt.deps)`,
          );
        }
        // If requested minimum is <= already selected, keep existing (MVS!)
        if (compareSemVer(reqSemver, existing.semver) <= 0) {
          return existing;
        }
        // Otherwise upgrade to the higher minimum version
      } else if (spec.ref.kind === 'commit') {
        if (existing.commit === spec.ref.sha) {
          return existing;
        }
        throw new DeduktDiagnosticError(
          'E8002',
          PKG_SPAN,
          `[PKG-022] conflicting commit pins for '${spec.identity}': ${existing.commit.slice(0, 12)} vs ${spec.ref.sha.slice(0, 12)} (use [replace] in dedukt.deps)`,
        );
      } else {
        // Branch or path already selected
        return existing;
      }
    }

    visiting.add(key);
    try {
      const snap = fetcher.resolve(spec);
      const edges: LockedDepEdge[] = [];
      const childDeps = snap.manifest ? [...snap.manifest.deps.values()] : [];
      childDeps.sort((a, b) => a.identity.localeCompare(b.identity));

      for (const childSpec of childDeps) {
        const childNode = visit(childSpec, false);
        edges.push({
          alias: childSpec.alias,
          identity: childNode.identity,
          commit: childNode.commit,
        });
      }

      const node: SelectedNode = {
        identity: spec.identity,
        alias: existing ? existing.alias : spec.alias,
        majorSlot: spec.majorSlot,
        semver: reqSemver,
        commit: snap.commit,
        snapshot: snap,
        edges,
      };
      selected.set(key, node);
      return node;
    } finally {
      visiting.delete(key);
    }
  };

  // Sort direct deps by alias for 100% deterministic traversal
  const rootDeps = [...root.deps.values()].sort((a, b) => a.alias.localeCompare(b.alias));
  for (const dep of rootDeps) {
    visit(dep, true);
  }

  const packages: LockedPackage[] = [...selected.values()]
    .map((n) => ({
      identity: n.identity,
      alias: n.alias,
      sourceUrl: n.snapshot.sourceUrl,
      packageName: n.snapshot.packageName,
      majorSlot: n.majorSlot,
      version: n.snapshot.version,
      commit: n.commit,
      treeHash: n.snapshot.treeHash,
      deps: n.edges,
      ffiArtifacts: (n.snapshot.manifest?.ffiArtifacts ?? []) as readonly FfiArtifactSpec[],
    }))
    .sort((a, b) =>
      a.identity !== b.identity ? a.identity.localeCompare(b.identity) : a.majorSlot - b.majorSlot,
    );

  return { lockVersion: 1, packages };
}
