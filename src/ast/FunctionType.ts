import type { SourceSpan } from '../diagnostics/index.ts';
import type { Annotation } from './Annotation.ts';
import type { Param } from './Param.ts';
import type { TypeExpr } from './TypeExpr.ts';

export interface FunctionType {
  readonly kind: 'FunctionType';
  readonly params: Param[];
  readonly returnType: TypeExpr;
  readonly annotations: Annotation[];
  readonly span: SourceSpan;
}
