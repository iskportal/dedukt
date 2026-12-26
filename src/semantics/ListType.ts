import type { Type } from './Type.ts';

export interface ListType {
  readonly kind: 'List';
  readonly element: Type;
}
