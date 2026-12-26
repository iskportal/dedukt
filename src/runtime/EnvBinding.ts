import type { Value } from './Value.ts';

export type EnvBinding =
  | { readonly kind: 'Val'; readonly value: Value }
  | { readonly kind: 'Ref'; readonly loc: number };
