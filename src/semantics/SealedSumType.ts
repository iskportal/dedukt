import type { SymbolId } from './index.ts';
import type { Type } from './Type.ts';

export interface SealedSumType {
  readonly kind: 'Sealed';
  readonly sym: SymbolId;
  readonly name: string;
  readonly typeArgs: readonly Type[];
  readonly variants: readonly SymbolId[];
}
