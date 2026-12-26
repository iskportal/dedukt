/** 1-based inclusive line range in a `.dk` source file. */
export interface LineRange {
  readonly startLine: number;
  readonly endLine: number;
}
