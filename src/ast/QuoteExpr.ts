import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

/**
 * [SYM-QUOT-001], [KERN-QUOTE-001..002], Ch. 34.2:
 * Typed hygienic AST quotation `quote { inner }` producing `Expr<T>`.
 */
export interface QuoteExpr {
  readonly kind: 'QuoteExpr';
  readonly inner: Expr;
  readonly span: SourceSpan;
}
