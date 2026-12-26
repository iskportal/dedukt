/** JSON-RPC 2.0 notification message (no `id`). */
export interface LspNotification {
  readonly jsonrpc: '2.0';
  readonly method: string;
  readonly params?: unknown;
}
