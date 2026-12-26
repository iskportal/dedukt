import type { SourceSpan } from '../diagnostics/index.ts';

// ============================================================================
// Patterns & Branches (for WhenExpr)
// ============================================================================

export interface WildPat {
  readonly kind: 'WildPat';
  readonly span: SourceSpan;
}
