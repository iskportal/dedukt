import type { SourceSpan } from '../diagnostics/index.ts';
import type { KRecExpr } from './KRecExpr.ts';

export interface KStructRecBranch {
  readonly conName: string;
  /** Body under `a_0 .. a_{A-1}` (constructor args; innermost is #0). */
  readonly body: KRecExpr;
  readonly span?: SourceSpan;
}
