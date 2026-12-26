import type { LspResponseError } from './LspResponseError.ts';

/** JSON-RPC 2.0 response message. */
export interface LspResponse {
  readonly jsonrpc: '2.0';
  readonly id: number | string | null;
  readonly result?: unknown;
  readonly error?: LspResponseError;
}
