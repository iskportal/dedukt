import type { SymbolEntry } from './SymbolEntry.ts';

export interface UfcsCandidateList {
  readonly memberName: string;
  /** Tier 1: Direct members on a statically known Context receiver. */
  readonly tier1Direct: SymbolEntry[];
  /** Tier 2: Callable functions in lexical scope chain. */
  readonly tier2Lexical: SymbolEntry[];
  /** Tier 3: Callable functions brought into scope via `using`. */
  readonly tier3Imported: SymbolEntry[];
}
