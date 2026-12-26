import type { KTerm } from './KTerm.ts';

// ============================================================================
// Contexts, Global Constants & Inductive Block Declarations (Ch. 24.1 & 24.6)
// ============================================================================

export interface KCtxAssum {
  readonly kind: 'Assum';
  readonly name?: string;
  readonly type: KTerm;
}
