import type { SourceSpan } from '../diagnostics/index.ts';

// ============================================================================
// Expressions & Bindings
// ============================================================================

export interface Ident {
  readonly kind: 'Ident';
  readonly name: string;
  readonly span: SourceSpan;
}
