import type { OperatorTokenNode } from '../ast/index.ts';

export interface OperatorSegmentSplit {
  readonly postfixOps: readonly OperatorTokenNode[];
  /** Infix operator token, or null for virtual JUXTA between postfix(eL) and prefix(eR). */
  readonly infixOp: OperatorTokenNode | null;
  readonly prefixOps: readonly OperatorTokenNode[];
}
