import type { SymbolEntry } from './SymbolEntry.ts';

export interface ImportRecord {
  readonly entry: SymbolEntry;
  /** Source context/module symbol key from which this entry was imported. */
  readonly sourceKey: string;
}
