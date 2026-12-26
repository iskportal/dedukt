import type { SourceSpan } from '../diagnostics/index.ts';

// ============================================================================
// 2. `when` Case-Tree Translation to Nested `elim` ([TRAN-WHEN-001..002], E4020)
// ============================================================================

export type KPattern =
  | { readonly kind: 'PatWild'; readonly span?: SourceSpan }
  | { readonly kind: 'PatVar'; readonly name: string; readonly span?: SourceSpan }
  | {
      readonly kind: 'PatCon';
      readonly indName: string;
      readonly conName: string;
      readonly subPatterns: readonly KPattern[];
      readonly span?: SourceSpan;
    };
