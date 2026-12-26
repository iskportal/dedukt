import type { Expr, TypeExpr } from '../ast/index.ts';

export interface PatternMatchOptions {
  /**
   * Optional callback to verify a metavariable's type constraint `x : T`.
   * Return `true` if `expr` satisfies `typeConstraint`, `false` if not.
   * May throw `DeduktDiagnosticError('E4008', ...)` on conversion fuel
   * exhaustion, which MUST propagate per `[PATL-MATCH-002]`.
   */
  readonly checkTypeConstraint?: (expr: Expr, typeConstraint: TypeExpr) => boolean;
  /**
   * Optional callback to verify a metavariable's property constraint `x :: P`.
   */
  readonly checkPropertyConstraint?: (expr: Expr, propConstraint: TypeExpr) => boolean;
  /**
   * Optional custom compile-time evaluator for `if (cond)` guards.
   * Should return `boolean` or throw `E5011` if unevaluable at compile time.
   */
  readonly evalGuard?: (guard: Expr, bindings: ReadonlyMap<string, Expr>) => boolean;
  /**
   * Optional symbol identity comparator for pattern constants (`[PATL-DECL-001]`).
   * Defaults to identifier name equality.
   */
  readonly sameConstantSymbol?: (patternName: string, subjectName: string) => boolean;
}
