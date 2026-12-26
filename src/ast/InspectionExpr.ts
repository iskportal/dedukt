import type { SourceSpan } from '../diagnostics/index.ts';
import type { OperatorTokenNode } from './OperatorTokenNode.ts';
import type { InspectionDetailLevel } from './InspectionDetailLevel.ts';

/**
 * [NOT-INSP-001..002]: Compile-time operator inspection `op?` (`List<NotationInfo>`)
 * or `op??` (`List<NotationDetail>`).
 */
export interface InspectionExpr {
  readonly kind: 'InspectionExpr';
  readonly operator: OperatorTokenNode;
  readonly level: InspectionDetailLevel;
  readonly span: SourceSpan;
}
