import type { LspRange } from './LspRange.ts';

/** LSP document location (`file://` URI + 0-based range). */
export interface LspLocation {
  readonly uri: string;
  readonly range: LspRange;
}
