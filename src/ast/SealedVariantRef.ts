import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeArg } from './TypeArg.ts';

// ============================================================================
// Declarations & Module
// ============================================================================

export interface SealedVariantRef {
  readonly kind: 'SealedVariantRef';
  readonly name: string[];
  readonly typeArgs: TypeArg[];
  readonly span: SourceSpan;
}
