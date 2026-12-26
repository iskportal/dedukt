import type { SourceSpan } from '../diagnostics/index.ts';
import type { ConstraintOp } from './ConstraintOp.ts';
import type { TypeExpr } from './TypeExpr.ts';

export interface Constraint {
  readonly kind: 'Constraint';
  readonly op: ConstraintOp;
  readonly types: TypeExpr[];
  readonly span: SourceSpan;
}
