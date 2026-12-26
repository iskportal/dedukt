import type { SourceSpan } from '../diagnostics/index.ts';
import type { OperatorTokenNode } from './OperatorTokenNode.ts';
import type { SurfaceChainSeparator } from './SurfaceChainSeparator.ts';
import type { Expr } from './Expr.ts';

export interface SurfaceChainSegment {
  readonly kind: 'SurfaceChainSegment';
  readonly leadingOps: OperatorTokenNode[];
  readonly operands: Expr[];
  readonly separators: SurfaceChainSeparator[];
  readonly trailingOps: OperatorTokenNode[];
  readonly span: SourceSpan;
}
