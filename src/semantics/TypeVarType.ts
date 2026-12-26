import type { SymbolId } from './index.ts';

export interface TypeVarType {
  readonly kind: 'TypeVar';
  readonly sym: SymbolId;
  readonly name: string;
}
