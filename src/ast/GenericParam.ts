import type { SourceSpan } from '../diagnostics/index.ts';
import type { Variance } from './Variance.ts';
import type { Constraint } from './Constraint.ts';

export interface GenericParam {
  readonly kind: 'GenericParam';
  readonly variance: Variance;
  readonly names: string[];
  readonly constraints: Constraint[];
  readonly span: SourceSpan;
}
