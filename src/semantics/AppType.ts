import type { SymbolId } from './index.ts';
import type { Type } from './Type.ts';

export interface AppType {
  readonly kind: 'App';
  readonly sym: SymbolId;
  readonly name: string;
  readonly typeArgs: readonly Type[];
}
