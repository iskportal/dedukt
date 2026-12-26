import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './index.ts';

// ============================================================================
// 4. Well-Founded Recursion via `Acc` Accessibility Induction ([TRAN-REC-003..004])
// ============================================================================

export type KWfBodyExpr =
  | { readonly kind: 'WfCore'; readonly term: KTerm }
  | {
      readonly kind: 'WfCall';
      readonly arg: KTerm;
      /** Proof term `p_y : R y x`; missing or ill-typed proof -> `E6002` ([TRAN-REC-004]). */
      readonly decreasingProof?: KTerm;
      readonly span?: SourceSpan;
    }
  | { readonly kind: 'WfApp'; readonly fn: KWfBodyExpr; readonly arg: KWfBodyExpr; readonly span?: SourceSpan }
  | { readonly kind: 'WfLam'; readonly paramName?: string; readonly domain: KTerm; readonly body: KWfBodyExpr; readonly span?: SourceSpan };
