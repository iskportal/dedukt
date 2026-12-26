import type { LspNotification } from './LspNotification.ts';
import type { LspRequest } from './LspRequest.ts';
import type { LspResponse } from './LspResponse.ts';

/** Union of all JSON-RPC 2.0 / LSP 3.17 messages. */
export type LspMessage = LspRequest | LspResponse | LspNotification;
