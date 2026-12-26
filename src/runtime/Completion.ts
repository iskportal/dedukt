import type { Value } from './Value.ts';

export type Completion =
  | { readonly kind: 'val'; readonly value: Value }
  | { readonly kind: 'ret'; readonly value: Value }
  | { readonly kind: 'raise'; readonly value: Value };
