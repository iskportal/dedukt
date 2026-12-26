import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeExpr } from './TypeExpr.ts';
import type { Expr } from './Expr.ts';

export interface MutBind {
  readonly kind: 'MutBind';
  readonly name: string;
  readonly isLocal: boolean;
  readonly typeAnn: TypeExpr | null;
  readonly init: Expr;
  readonly span: SourceSpan;
}
