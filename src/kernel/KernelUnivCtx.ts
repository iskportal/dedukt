import type { KLevelConstraint } from './index.ts';
import type { DiffGraph } from './DiffGraph.ts';

export interface KernelUnivCtx {
  readonly declaredVars: ReadonlySet<string>;
  readonly constraints: readonly KLevelConstraint[];
  readonly branches: readonly DiffGraph[];
}
