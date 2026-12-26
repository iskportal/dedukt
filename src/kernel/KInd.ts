import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevel } from './KLevel.ts';

export interface KInd {
  readonly kind: 'Ind';
  readonly name: string;
  readonly levels: readonly KLevel[];
  readonly span?: SourceSpan;
}
