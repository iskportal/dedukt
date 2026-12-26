import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeExpr } from './TypeExpr.ts';
import type { Expr } from './Expr.ts';

/** [DECL-MULTI-001..002]: x1, ..., xn : T := e; */
export interface MultiBind {
  readonly kind: 'MultiBind';
  readonly names: string[];
  readonly isLocal: boolean;
  readonly isMut: boolean;
  readonly typeAnn: TypeExpr | null;
  readonly init: Expr;
  readonly span: SourceSpan;
}
