import { JuxtaChainContext } from '../generated/DeduKtParser.ts';
import type { Expr, SourceSpan } from '../ast/index.ts';
import type { RuleContextLike } from './RuleContextLike.ts';
import { spanOf } from './lower.ts';

// ============================================================================
// Public Entry Point
// ============================================================================

export interface LowerHelpers {
  lowerJuxtaChain(ctx: JuxtaChainContext): Expr;
  spanOf(ctx: RuleContextLike): SourceSpan;
}
