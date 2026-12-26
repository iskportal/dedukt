import type { SourceSpan } from '../diagnostics/index.ts';
import type { WhenBranch } from './WhenBranch.ts';
import type { Expr } from './Expr.ts';

export interface WhenExpr {
  readonly kind: 'WhenExpr';
  readonly scrutinee: Expr | null;
  readonly branches: WhenBranch[];
  readonly span: SourceSpan;
}
