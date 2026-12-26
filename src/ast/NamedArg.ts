import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

export interface NamedArg {
  readonly kind: 'NamedArg';
  readonly name: string;
  readonly value: Expr;
  readonly span: SourceSpan;
}
