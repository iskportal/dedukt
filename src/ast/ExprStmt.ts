import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

// ============================================================================
// Statements
// ============================================================================

export interface ExprStmt {
  readonly kind: 'ExprStmt';
  readonly expr: Expr;
  readonly span: SourceSpan;
}
