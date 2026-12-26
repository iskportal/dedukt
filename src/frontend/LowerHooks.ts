import { OperatorChainContext, PipePlaceholderExprContext } from '../generated/DeduKtParser.ts';
import type { Expr, SourceSpan } from '../ast/index.ts';
import type { LowerHelpers } from './LowerHelpers.ts';

export interface LowerHooks {
  readonly elaborateOperatorChain?: (ctx: OperatorChainContext, helpers: LowerHelpers) => Expr;
  readonly lowerPipePlaceholder?: (ctx: PipePlaceholderExprContext, span: SourceSpan) => Expr;
}
