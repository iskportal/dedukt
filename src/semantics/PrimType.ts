import type { PrimTypeName } from './PrimTypeName.ts';

export interface PrimType {
  readonly kind: 'Prim';
  readonly name: PrimTypeName;
}
