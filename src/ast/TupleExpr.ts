import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeArg } from './TypeArg.ts';
import type { Expr } from './Expr.ts';

/** O1: Tuple{a, b, c} or empty/object form Tuple<T>{,}. */
export interface TupleExpr {
  readonly kind: 'TupleExpr';
  readonly typeArgs: TypeArg[];
  readonly elements: Expr[];
  readonly isEmptyForm: boolean;
  readonly span: SourceSpan;
}
