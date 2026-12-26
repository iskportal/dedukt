import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

/**
 * [ELAB-JUX-001]: Surface juxtaposition chain `e1 e2 ... ek` (k >= 2).
 * Has no fixed meaning until Pass-2 resolves Juxtapose notations or
 * named operator factors.
 */
export interface JuxtaChain {
  readonly kind: 'JuxtaChain';
  readonly factors: Expr[];
  readonly span: SourceSpan;
}
