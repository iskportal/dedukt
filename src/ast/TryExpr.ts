import type { SourceSpan } from '../diagnostics/index.ts';
import type { BlockExpr } from './BlockExpr.ts';
import type { CatchClause } from './CatchClause.ts';

export interface TryExpr {
  readonly kind: 'TryExpr';
  readonly body: BlockExpr;
  readonly catches: readonly CatchClause[];
  readonly finallyBlock: BlockExpr | null;
  readonly span: SourceSpan;
}
