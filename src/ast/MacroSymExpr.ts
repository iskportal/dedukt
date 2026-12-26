import type { SourceSpan } from '../diagnostics/index.ts';

/** Surface macro symbol (e.g. `\alpha`, `\psi`) in primary expression position. */
export interface MacroSymExpr {
  readonly kind: 'MacroSymExpr';
  readonly name: string;
  readonly span: SourceSpan;
}
