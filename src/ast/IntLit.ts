import type { SourceSpan } from '../diagnostics/index.ts';

// ============================================================================
// Literals (Ch. 34.2 + [TYPE-LIT-002])
// ============================================================================

export interface IntLit {
  readonly kind: 'IntLit';
  /** Original source token text. */
  readonly raw: string;
  /** Exact arbitrary-precision integer value. */
  readonly value: bigint;
  readonly radix: 2 | 8 | 10 | 16;
  readonly suffix: string | null;
  readonly span: SourceSpan;
}
