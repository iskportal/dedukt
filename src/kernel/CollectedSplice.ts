import type { SourceSpan } from '../diagnostics/index.ts';
import type { KTerm } from './index.ts';

// ============================================================================
// [KERN-QUOTE-001..002]: Quotation Scoping & Splice Normalization
// ============================================================================

export interface CollectedSplice {
  readonly expr: KTerm;
  readonly span?: SourceSpan;
}
