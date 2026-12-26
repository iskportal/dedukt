/** Options for `checkSource` and `checkProject`. */
export interface CheckOptions {
  /** Logical filename for diagnostics when checking in-memory source (default `'<input>.dk'`). */
  readonly file?: string;
  /** Optional project root directory for multi-file `checkProject`. */
  readonly rootDir?: string;
  /** Enable `'proof'` profile and DeduKt-CIC kernel verification. */
  readonly proof?: boolean;
  /** Allow compile-time notation inspection (`op?`/`op??`). */
  readonly comptime?: boolean;
  /** Optional in-memory file overlays keyed by absolute file path (for LSP unsaved buffers). */
  readonly overlays?: ReadonlyMap<string, string>;
}
