import type { SourceSpan } from '../diagnostics/index.ts';
import type { Annotation } from './Annotation.ts';
import type { Constraint } from './Constraint.ts';
import type { GenericParam } from './GenericParam.ts';
import type { TypeExpr } from './TypeExpr.ts';
import type { Expr } from './Expr.ts';

export interface DefDecl {
  readonly kind: 'DefDecl';
  readonly name: string;
  readonly isLocal: boolean;
  readonly isMut: boolean;
  readonly genericParams: GenericParam[];
  readonly constraints: Constraint[];
  readonly typeAnn: TypeExpr | null;
  readonly init: Expr;
  readonly annotations: Annotation[];
  readonly span: SourceSpan;
}
