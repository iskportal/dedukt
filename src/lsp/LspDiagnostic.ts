import type { LspRange } from './LspRange.ts';

/** LSP 3.17 diagnostic item (severity: 1=Error, 2=Warning, 3=Info, 4=Hint). */
export interface LspDiagnostic {
  readonly range: LspRange;
  readonly severity: 1 | 2 | 3 | 4;
  readonly code: string;
  readonly source: string;
  readonly message: string;
}
