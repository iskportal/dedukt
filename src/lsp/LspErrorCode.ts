/** Standard JSON-RPC 2.0 and LSP 3.17 error codes. */
export enum LspErrorCode {
  ParseError = -32700,
  InvalidRequest = -32600,
  MethodNotFound = -32601,
  InvalidParams = -32602,
  InternalError = -32603,
  ServerNotInitialized = -32002,
}
