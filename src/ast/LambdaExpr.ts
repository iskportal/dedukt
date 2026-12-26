import type { SourceSpan } from '../diagnostics/index.ts';
import type { Param } from './Param.ts';
import type { TypeExpr } from './TypeExpr.ts';
import type { BlockExpr } from './BlockExpr.ts';

/** O5: 0+ parameters anonymous function () -> T := { ... }. */
export interface LambdaExpr {
  readonly kind: 'LambdaExpr';
  readonly params: Param[];
  readonly returnType: TypeExpr;
  readonly body: BlockExpr;
  readonly span: SourceSpan;
}
