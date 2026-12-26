import type { Readable, Writable } from 'node:stream';
import type { LspMessage } from './LspMessage.ts';

/**
 * Standard LSP 3.17 JSON-RPC 2.0 `Content-Length` stdio transport over Node streams.
 * Operates strictly on raw UTF-8 `Buffer` byte offsets so multi-byte Unicode math
 * symbols (`∂`, `∇`, `‖`, `⟨`, `⟩`) never drift framing boundaries.
 */
export class JsonRpcTransport {
  private buffer: Buffer = Buffer.alloc(0);
  private readonly input: Readable;
  private readonly output: Writable;
  private messageHandler: ((msg: LspMessage) => void) | null = null;
  private errorHandler: ((err: Error) => void) | null = null;
  private closeHandler: (() => void) | null = null;
  private started = false;

  constructor(input: Readable, output: Writable) {
    this.input = input;
    this.output = output;
  }

  /** Encodes a JSON-RPC message with an exact UTF-8 byte `Content-Length` header. */
  static encode(message: LspMessage): Buffer {
    const body = Buffer.from(JSON.stringify(message), 'utf8');
    const header = Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'ascii');
    return Buffer.concat([header, body]);
  }

  /** Registers the handler invoked for each decoded JSON-RPC message. */
  onMessage(handler: (msg: LspMessage) => void): void {
    this.messageHandler = handler;
  }

  /** Registers the handler invoked on framing or JSON parse errors. */
  onError(handler: (err: Error) => void): void {
    this.errorHandler = handler;
  }

  /** Registers the handler invoked when the input stream ends. */
  onClose(handler: () => void): void {
    this.closeHandler = handler;
  }

  /** Starts reading framed messages from the input stream. */
  start(): void {
    if (this.started) return;
    this.started = true;
    this.input.on('data', (chunk: Buffer | string) => {
      const bytes = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
      this.feed(bytes);
    });
    this.input.on('end', () => {
      this.closeHandler?.();
    });
    this.input.on('error', (err: Error) => {
      this.errorHandler?.(err);
    });
  }

  /** Writes a framed JSON-RPC message to the output stream. */
  send(message: LspMessage): void {
    this.output.write(JsonRpcTransport.encode(message));
  }

  /** Feeds raw bytes into the incremental frame parser (useful both live and in tests). */
  feed(chunk: Buffer): void {
    this.buffer = this.buffer.length === 0 ? chunk : Buffer.concat([this.buffer, chunk]);
    this.drainBuffer();
  }

  private drainBuffer(): void {
    while (true) {
      const headerEnd = this.buffer.indexOf('\r\n\r\n');
      if (headerEnd === -1) return;

      const headerText = this.buffer.subarray(0, headerEnd).toString('ascii');
      const contentLength = this.parseContentLength(headerText);
      if (contentLength === null) {
        this.buffer = this.buffer.subarray(headerEnd + 4);
        this.errorHandler?.(new Error(`Missing or invalid Content-Length header: ${headerText}`));
        continue;
      }

      const bodyStart = headerEnd + 4;
      const bodyEnd = bodyStart + contentLength;
      if (this.buffer.length < bodyEnd) {
        // Wait for remaining bytes of the current frame
        return;
      }

      const bodyBytes = this.buffer.subarray(bodyStart, bodyEnd);
      this.buffer = this.buffer.subarray(bodyEnd);

      try {
        const parsed = JSON.parse(bodyBytes.toString('utf8')) as LspMessage;
        this.messageHandler?.(parsed);
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        this.errorHandler?.(error);
      }
    }
  }

  private parseContentLength(headerText: string): number | null {
    const lines = headerText.split('\r\n');
    for (const line of lines) {
      const match = /^Content-Length\s*:\s*(\d+)\s*$/i.exec(line);
      if (match) {
        return Number.parseInt(match[1], 10);
      }
    }
    return null;
  }
}
