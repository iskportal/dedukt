import type { TokenLike } from './TokenLike.ts';

export interface RuleContextLike {
  readonly start: TokenLike | null;
  readonly stop: TokenLike | null;
}
