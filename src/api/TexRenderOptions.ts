/** Options for rendering a `.dk` document to LaTeX (`.tex`). */
export interface TexRenderOptions {
  readonly file?: string;
  readonly rootDir?: string;
  /** Evaluate the script and append LaTeX-formatted output blocks. */
  readonly eval?: boolean;
  /** Verify the document in the DeduKt-CIC proof kernel before emitting output. */
  readonly proof?: boolean;
  /** Allow compile-time notation inspection (`op?`/`op??`). */
  readonly comptime?: boolean;
  /** Wrap rendered body in a standalone `\documentclass{article}` LaTeX document. */
  readonly standalone?: boolean;
  /** Optional document title when `standalone: true`. */
  readonly title?: string;
}
