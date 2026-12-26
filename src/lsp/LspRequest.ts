/** JSON-RPC 2.0 request message. */
export interface LspRequest {
  readonly jsonrpc: '2.0';
  readonly id: number | string;
  readonly method: string;
  readonly params?: unknown;
}
