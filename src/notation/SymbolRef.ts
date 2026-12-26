import type { SymbolId } from '../semantics/index.ts';

export interface SymbolRef {
  readonly name: string;
  readonly sym?: SymbolId;
}
