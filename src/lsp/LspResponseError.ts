/** JSON-RPC 2.0 error object inside an LSP response. */
export interface LspResponseError {
  readonly code: number;
  readonly message: string;
  readonly data?: unknown;
}
