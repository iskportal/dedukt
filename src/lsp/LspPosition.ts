/** 0-based line and UTF-16 character offset in an LSP document. */
export interface LspPosition {
  readonly line: number;
  readonly character: number;
}
