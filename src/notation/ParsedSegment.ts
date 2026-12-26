import { ChainSeparatorContext, JuxtaChainContext, OperatorTokenContext } from '../generated/DeduKtParser.ts';

export interface ParsedSegment {
  readonly leadingOps: OperatorTokenContext[];
  readonly operands: JuxtaChainContext[];
  readonly separators: ChainSeparatorContext[];
  readonly trailingOps: OperatorTokenContext[];
}
