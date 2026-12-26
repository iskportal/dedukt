import type { LowerHooks } from './LowerHooks.ts';

export interface LowerOptions {
  readonly file?: string;
  readonly hooks?: LowerHooks;
  /**
   * Enable Milestone M7 surface lowering (`NotationDecl`, `QuoteExpr`,
   * `SpliceExpr`, `InspectionExpr`, `CircumfixExpr`, `SubscriptExpr`,
   * `SuperscriptExpr`, `JuxtaChain`, `MacroSymExpr`, `SurfaceOpChain`).
   * Defaults to false so `lowerCore(tree)` preserves the strict M1 Core subset.
   */
  readonly allowSurface?: boolean;
  /** Allow lowering try/catch/finally expressions (M16+). */
  readonly allowTry?: boolean;
  /**
   * Optional set of pre-declared identifier names visible in the enclosing
   * scope for `[PATL-DECL-001]` notation metavariable vs. constant separation.
   */
  readonly knownNames?: ReadonlySet<string>;
}
