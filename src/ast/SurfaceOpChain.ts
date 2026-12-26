import type { SourceSpan } from '../diagnostics/index.ts';
import type { SurfaceChainSegment } from './SurfaceChainSegment.ts';

/**
 * Un-elaborated Pass-1 surface operator/backtick chain preserved for notation
 * surface patterns (Ch. 20.2) and pre-Pass-2 surface lowering.
 */
export interface SurfaceOpChain {
  readonly kind: 'SurfaceOpChain';
  readonly segments: SurfaceChainSegment[];
  readonly span: SourceSpan;
}
