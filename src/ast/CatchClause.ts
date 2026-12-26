import type { SourceSpan } from '../diagnostics/index.ts';
import type { BlockExpr } from './BlockExpr.ts';
import type { TypeExpr } from './TypeExpr.ts';

export interface CatchClause {
  readonly kind: 'CatchClause';
  /** Binder name, or `null` for wildcard `catch (_ : Throwable)`. */
  readonly binder: string | null;
  readonly errorType: TypeExpr;
  readonly body: BlockExpr;
  readonly span: SourceSpan;
}
