/** Unencoded 0-based semantic token before LSP delta encoding. */
export interface RawSemanticToken {
  readonly line: number;
  readonly startChar: number;
  readonly length: number;
  readonly tokenType: number;
  readonly tokenModifiers: number;
}
