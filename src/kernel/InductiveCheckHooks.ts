import type { SourceSpan } from '../diagnostics/index.ts';
import type { KCtx, KLevel, KSort, KTerm, KernelEnv } from './index.ts';

/**
 * Callback hooks supplied by `kernel_check.ts` so `kernel_inductive.ts` stays free of
 * circular module imports while reusing the exact kernel WHNF, typing, and universe checker.
 */
export interface InductiveCheckHooks {
  readonly whnf: (env: KernelEnv, ctx: KCtx, term: KTerm) => KTerm;
  readonly inferSort: (env: KernelEnv, ctx: KCtx, term: KTerm) => KSort;
  readonly checkType: (env: KernelEnv, ctx: KCtx, term: KTerm, expected: KTerm) => void;
  readonly checkLevelDeclared: (level: KLevel, span?: SourceSpan) => void;
  readonly entailsLevelLeq: (lhs: KLevel, rhs: KLevel, strict?: boolean, span?: SourceSpan) => boolean;
  readonly checkNoForbiddenRealOps: (env: KernelEnv, term: KTerm) => void;
}
