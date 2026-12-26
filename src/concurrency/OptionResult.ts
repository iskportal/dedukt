export type OptionResult<T> =
  | { readonly isSome: true; readonly value: T }
  | { readonly isSome: false; readonly value: null };
