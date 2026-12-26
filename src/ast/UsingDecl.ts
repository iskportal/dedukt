import type { SourceSpan } from '../diagnostics/index.ts';
import type { Annotation } from './Annotation.ts';
import type { Expr } from './Expr.ts';

export interface UsingDecl {
  readonly kind: 'UsingDecl';
  readonly isLocal: boolean;
  readonly target: Expr;
  readonly annotations: Annotation[];
  readonly span: SourceSpan;
}
