import type { Expr, TypeExpr } from '../ast/index.ts';

export interface SurfaceTypeOracle {
  /** Hash of typing environment Γ for `(S, Γ, E)` memoization ([ELAB-ALT-001]). */
  readonly envHash: string;
  /** Infer static type name of a leaf expression, or null if untyped. */
  inferLeafType(expr: Expr): string | null;
  /** Subtype relation `actual <: expected` (defaults to equality). */
  isSubtype?(actualType: string, expectedType: string): boolean;
  /** Optional check for pattern metavariable type constraints `x : T`. */
  checkTypeConstraint?(expr: Expr, typeConstraint: TypeExpr): boolean;
}
