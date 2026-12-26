import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevel, KSort, KTerm } from './index.ts';
import type { KWfBodyExpr } from './KWfBodyExpr.ts';

export interface KWfRecSpec {
  readonly fnName: string;
  readonly domain: KTerm;
  readonly domainLevel: KLevel;
  /** Dependent codomain `B(x)` under `x : domain` (index 0 = `x`). */
  readonly codomain: KTerm;
  readonly codomainSort: KSort;
  /** Well-founded relation `R : domain -> domain -> Prop`. */
  readonly relation: KTerm;
  /** Proof `wf : Π (x : domain). Acc<domainLevel> domain relation x`. Missing -> `E6002`. */
  readonly wfProof?: KTerm;
  /**
   * Body `b` under `x : domain` (index 0 = `x`), where recursive calls use `WfCall(y, p_y)`.
   */
  readonly body: KWfBodyExpr;
  readonly span?: SourceSpan;
}
