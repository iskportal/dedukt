import type { SourceSpan } from '../diagnostics/index.ts';
import type { Expr } from './Expr.ts';

export interface MemberAccess {
  readonly kind: 'MemberAccess';
  readonly receiver: Expr;
  readonly member: string;
  readonly span: SourceSpan;
}
