import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './index.ts';

// ============================================================================
// 3. Structural Recursion Translation ([TRAN-REC-001..002], E6002)
// ============================================================================

/**
 * Surface/proof-level expression supporting self-recursive calls `RecCall` before translation
 * into pure kernel `elim` applications.
 */
export type KRecExpr =
  | { readonly kind: 'Core'; readonly term: KTerm }
  | { readonly kind: 'RecCall'; readonly targetFn: string; readonly arg: KTerm; readonly span?: SourceSpan }
  | { readonly kind: 'RecApp'; readonly fn: KRecExpr; readonly arg: KRecExpr; readonly span?: SourceSpan }
  | { readonly kind: 'RecLam'; readonly paramName?: string; readonly domain: KTerm; readonly body: KRecExpr; readonly span?: SourceSpan };
