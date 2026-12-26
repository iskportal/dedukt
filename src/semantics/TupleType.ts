import type { Type } from './Type.ts';

export interface TupleType {
  readonly kind: 'Tuple';
  readonly elements: readonly Type[];
}
