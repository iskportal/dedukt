import type { SourceSpan } from '../diagnostics/index.ts';
import type { CircumfixDelimiter } from './CircumfixDelimiter.ts';
import type { Expr } from './Expr.ts';

/**
 * [PATL-FIX-001]: Surface circumfix forms `|e|`, `‖e‖` (U+2016), and
 * `⟨e1, ..., en⟩` (U+27E8..U+27E9). No built-in meaning; elaborated via
 * active Circumfix notations or `notation` patterns.
 */
export interface CircumfixExpr {
  readonly kind: 'CircumfixExpr';
  readonly delimiter: CircumfixDelimiter;
  readonly openToken: string;
  readonly closeToken: string;
  readonly args: Expr[];
  readonly span: SourceSpan;
}
