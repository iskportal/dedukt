import type { SourceSpan } from '../diagnostics/index.ts';
import type { UnitLit } from './UnitLit.ts';
import type { BlockExpr } from './BlockExpr.ts';
import type { Expr } from './Expr.ts';

export interface IfExpr {
  readonly kind: 'IfExpr';
  readonly cond: Expr;
  readonly thenBranch: BlockExpr;
  /** Missing else branch is normalized to UnitLit per Ch. 34.2. */
  readonly elseBranch: IfExpr | BlockExpr | UnitLit;
  readonly span: SourceSpan;
}
