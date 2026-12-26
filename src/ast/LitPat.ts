import type { SourceSpan } from '../diagnostics/index.ts';
import type { LiteralExpr } from './LiteralExpr.ts';

export interface LitPat {
  readonly kind: 'LitPat';
  readonly literal: LiteralExpr;
  readonly span: SourceSpan;
}
