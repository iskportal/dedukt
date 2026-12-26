import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeArg } from './TypeArg.ts';
import type { CallArg } from './CallArg.ts';
import type { Expr } from './Expr.ts';

export interface CallExpr {
  readonly kind: 'CallExpr';
  readonly callee: Expr;
  readonly typeArgs: TypeArg[];
  readonly args: CallArg[];
  readonly span: SourceSpan;
}
