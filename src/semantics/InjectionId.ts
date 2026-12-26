import type { SymbolId } from './SymbolId.ts';

/** O9 / [IND-VAR-000]: Distinct canonical injection per (Vi, S) pair. */
export interface InjectionId {
  readonly id: number;
  readonly variant: SymbolId;
  readonly sealedParent: SymbolId;
}
