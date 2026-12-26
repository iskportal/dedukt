import type { OperatorNotationEntry } from './index.ts';

export type PrecTreeNode =
  | { readonly kind: 'Leaf'; readonly operandIndex: number }
  | {
      readonly kind: 'Bin';
      readonly op: OperatorNotationEntry;
      readonly left: PrecTreeNode;
      readonly right: PrecTreeNode;
    };
