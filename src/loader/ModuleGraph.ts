import type { ImportEdge } from './ImportEdge.ts';
import type { ParsedFileEntry } from './ParsedFileEntry.ts';

/**
 * Acyclic dependency graph over discovered `.dk` files in a directory-tree project.
 * Stores nodes, directed import edges, package-to-files mappings, and topological order.
 */
export class ModuleGraph {
  readonly rootDir: string;
  readonly entryFile: string;
  readonly nodes: ReadonlyMap<string, ParsedFileEntry>;
  readonly edges: readonly ImportEdge[];
  readonly topoOrder: readonly string[];
  readonly packageFiles: ReadonlyMap<string, readonly string[]>;

  constructor(
    rootDir: string,
    entryFile: string,
    nodes: ReadonlyMap<string, ParsedFileEntry>,
    edges: readonly ImportEdge[],
    topoOrder: readonly string[],
    packageFiles: ReadonlyMap<string, readonly string[]>,
  ) {
    this.rootDir = rootDir;
    this.entryFile = entryFile;
    this.nodes = nodes;
    this.edges = edges;
    this.topoOrder = topoOrder;
    this.packageFiles = packageFiles;
  }

  /** Returns canonical file paths in dependency-first topological order. */
  getOrder(): readonly string[] {
    return this.topoOrder;
  }

  /** Returns direct dependency file paths imported by `filePath`. */
  getDependencies(filePath: string): readonly string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const e of this.edges) {
      if (e.fromFile === filePath && !seen.has(e.toFile)) {
        seen.add(e.toFile);
        out.push(e.toFile);
      }
    }
    return out;
  }

  /** Returns all `.dk` files contributing to `packageName`. */
  getFilesForPackage(packageName: string): readonly string[] {
    return this.packageFiles.get(packageName) ?? [];
  }
}
