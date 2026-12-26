/** Configuration options for `LspServer`. */
export interface LspServerOptions {
  /** Enable live DeduKt-CIC proof-mode checking (can also be set via `initializationOptions.proof`). */
  readonly proof?: boolean;
  /** Enable compile-time notation inspection (`op?`/`op??`). */
  readonly comptime?: boolean;
  /** Explicit workspace root directory (otherwise inferred from `initialize.rootUri` or `rootPath`). */
  readonly rootDir?: string;
  /** Callback invoked when the client sends `exit` (defaults to `process.exit`). */
  readonly onExit?: (code: number) => void;
}
