import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeExpr } from './TypeExpr.ts';

export interface TypeTestPat {
  readonly kind: 'TypeTestPat';
  readonly target: TypeExpr;
  readonly span: SourceSpan;
}
