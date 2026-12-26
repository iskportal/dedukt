import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevel, KSort, KTerm } from './index.ts';
import type { KStructRecBranch } from './KStructRecBranch.ts';

export interface KStructRecSpec {
  readonly fnName: string;
  readonly blockName: string;
  readonly levels?: readonly KLevel[];
  readonly paramArgs?: readonly KTerm[];
  /** Result type `B` in the enclosing context `ctx` (non-dependent `I -> B`). */
  readonly returnType: KTerm;
  readonly motiveSort: KSort;
  readonly branches: readonly KStructRecBranch[];
  readonly span?: SourceSpan;
}
