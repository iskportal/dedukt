import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevel } from './KLevel.ts';

export interface KConst {
  readonly kind: 'Const';
  readonly name: string;
  readonly levels: readonly KLevel[];
  readonly span?: SourceSpan;
}
