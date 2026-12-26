import type { LspRange } from './LspRange.ts';

/** LSP 3.17 hover response payload. */
export interface LspHover {
  readonly contents: {
    readonly kind: 'markdown' | 'plaintext';
    readonly value: string;
  };
  readonly range?: LspRange;
}
