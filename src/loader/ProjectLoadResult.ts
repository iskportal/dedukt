import type { KernelVerifyResult } from '../kernel/index.ts';
import type { SymbolTable } from '../semantics/index.ts';
import type { LoadedModule } from './LoadedModule.ts';
import type { LoaderWarning } from './LoaderWarning.ts';
import type { ModuleGraph } from './ModuleGraph.ts';

/** Result of loading, resolving, and type-checking a multi-file `.dk` project. */
export interface ProjectLoadResult {
  readonly rootDir: string;
  readonly entryFile: string;
  readonly entry: LoadedModule;
  /** All loaded modules in topological order (dependencies first, entry last). */
  readonly modules: readonly LoadedModule[];
  /** Lookup map from canonical file path to `LoadedModule`. */
  readonly byFile: ReadonlyMap<string, LoadedModule>;
  /** Aggregated warnings (e.g. `W1001`) across all loaded files. */
  readonly warnings: readonly LoaderWarning[];
  readonly graph: ModuleGraph;
  readonly symbols: SymbolTable;
  /** Populated when proof-kernel verification (`--proof`) was requested. */
  readonly kernelResult?: KernelVerifyResult;
}
