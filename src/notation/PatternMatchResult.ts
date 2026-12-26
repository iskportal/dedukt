import type { Expr, NotationDecl } from '../ast/index.ts';

// ============================================================================
// Public Types
// ============================================================================

export interface PatternMatchResult {
  readonly decl: NotationDecl;
  /** Mapping from metavariable name to matched surface subexpression. */
  readonly bindings: Map<string, Expr>;
  /** Order in which metavariables were first bound during left-to-right scan. */
  readonly surfaceOrder: string[];
}
