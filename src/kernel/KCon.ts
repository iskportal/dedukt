import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevel } from './KLevel.ts';

export interface KCon {
  readonly kind: 'Con';
  readonly indName: string;
  readonly conName: string;
  readonly levels: readonly KLevel[];
  readonly span?: SourceSpan;
}
