import type { Type } from './Type.ts';

/**
 * Ch. 24.8, Ch. 27.1, Ch. 34.2 ([INTF-AST-004]):
 * Opaque typed AST quotation type `Expr<T>`. Invariant in `inner`.
 */
export interface ExprType {
  readonly kind: 'Expr';
  readonly inner: Type;
}
