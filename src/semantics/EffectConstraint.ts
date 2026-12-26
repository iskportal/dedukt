import type { SourceSpan } from '../diagnostics/index.ts';
import type { EffectExpr } from './EffectExpr.ts';

export interface EffectConstraint {
  readonly lower: EffectExpr;
  readonly upper: EffectExpr;
  readonly span: SourceSpan;
}
