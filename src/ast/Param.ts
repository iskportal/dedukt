import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeExpr } from './TypeExpr.ts';

export interface Param {
  readonly kind: 'Param';
  /** Parameter binder name, or null for an unnamed simple function parameter. */
  readonly name: string | null;
  readonly type: TypeExpr;
  readonly span: SourceSpan;
}
