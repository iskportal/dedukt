import { SymbolTable } from './index.ts';
import type { ResolvedModule } from './ResolvedModule.ts';

export interface ResolveOptions {
  /** Shared symbol table across multiple modules; fresh if omitted. */
  readonly symbols?: SymbolTable;
  /** Default module name when `mod.pkg` is null. */
  readonly defaultModuleName?: string;
  /** Optional already-resolved external modules keyed by package name (for `using pkg`). */
  readonly externalModules?: ReadonlyMap<string, ResolvedModule>;
}
