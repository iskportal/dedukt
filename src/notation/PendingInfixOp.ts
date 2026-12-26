import type { SourceSpan } from '../ast/index.ts';
import type { OperatorSpec } from './OperatorSpec.ts';

// ============================================================================
// Core Elaborator Implementation
// ============================================================================

export interface PendingInfixOp {
  readonly spec: OperatorSpec;
  readonly span: SourceSpan;
}
