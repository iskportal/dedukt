import type { LspPosition } from './LspPosition.ts';

/** 0-based start/end range in an LSP document. */
export interface LspRange {
  readonly start: LspPosition;
  readonly end: LspPosition;
}
