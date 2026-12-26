import type { SourceSpan } from '../diagnostics/index.ts';
import type { Pattern } from './Pattern.ts';
import type { Expr } from './Expr.ts';

export interface WhenBranch {
  readonly kind: 'WhenBranch';
  readonly patterns: Pattern[];
  readonly guard: Expr | null;
  readonly body: Expr;
  readonly isElse: boolean;
  readonly span: SourceSpan;
}
