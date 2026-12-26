import { isAbsolute, resolve } from 'node:path';
import { DeduktEngine, type CheckResult, type EngineDiagnostic, type InspectInfo } from '../api/index.ts';
import type { SourceSpan } from '../diagnostics/index.ts';
import { formatType, symbolKey } from '../semantics/index.ts';
import { DocumentStore } from './DocumentStore.ts';
import type { JsonRpcTransport } from './JsonRpcTransport.ts';
import type { LspCompletionItem } from './LspCompletionItem.ts';
import type { LspDiagnostic } from './LspDiagnostic.ts';
import { LspErrorCode } from './LspErrorCode.ts';
import type { LspHover } from './LspHover.ts';
import type { LspLocation } from './LspLocation.ts';
import type { LspMessage } from './LspMessage.ts';
import type { LspNotification } from './LspNotification.ts';
import type { LspPosition } from './LspPosition.ts';
import type { LspRange } from './LspRange.ts';
import type { LspRequest } from './LspRequest.ts';
import type { LspResponse } from './LspResponse.ts';
import type { LspServerOptions } from './LspServerOptions.ts';
import type { OpenDocument } from './OpenDocument.ts';
import { SemanticTokensEncoder } from './SemanticTokensEncoder.ts';

const HARD_KEYWORDS = [
  'package', 'using', 'local', 'lazy', 'mut', 'return',
  'if', 'else', 'when', 'while', 'for', 'in', 'is',
  'break', 'continue', 'try', 'catch', 'finally', 'throw',
  'sealed', 'enum', 'out', 'forall', 'exists', 'axiom',
  'quote', 'splice', 'do', 'notation', 'true', 'false',
] as const;

const BUILTIN_TYPES = [
  'Any', 'Nothing', 'Unit', 'Bool', 'Char', 'String',
  'Nat', 'Int', 'Int32', 'Int64', 'UInt32', 'UInt64',
  'Rational', 'Real', 'Float32', 'Float64',
  'Tuple', 'List', 'Option', 'Result', 'Throwable',
  'Prop', 'Type', 'Level', 'Expr',
  'Task', 'TaskScope', 'Atomic', 'Mutex', 'Channel',
] as const;

/**
 * DeduKt Language Server (LSP 3.17) delegating all parsing, resolution,
 * type-checking, notation inspection, and DeduKt-CIC proof checking to `src/api/`.
 */
export class LspServer {
  private readonly engine = new DeduktEngine();
  private readonly store = new DocumentStore();
  private readonly semanticEncoder = new SemanticTokensEncoder();
  private readonly checkCache = new Map<string, CheckResult>();
  private readonly onExit: (code: number) => void;

  private transport: JsonRpcTransport | null = null;
  private initialized = false;
  private shutdownRequested = false;
  private proofMode: boolean;
  private comptime: boolean;
  private rootDir?: string;

  constructor(options: LspServerOptions = {}) {
    this.proofMode = options.proof ?? false;
    this.comptime = options.comptime ?? false;
    this.rootDir = options.rootDir;
    this.onExit = options.onExit ?? ((code: number) => process.exit(code));
  }

  /** Attaches this server to a JSON-RPC stdio transport and begins listening. */
  attach(transport: JsonRpcTransport): void {
    this.transport = transport;
    transport.onMessage((msg) => this.handleMessage(msg));
    transport.onError((err) => {
      this.sendResponse({
        jsonrpc: '2.0',
        id: null,
        error: { code: LspErrorCode.ParseError, message: err.message },
      });
    });
    transport.start();
  }

  /** Exposes the underlying `DocumentStore` (useful for testing and inspection). */
  getDocumentStore(): DocumentStore {
    return this.store;
  }

  /** Returns the latest cached `CheckResult` for an open document URI, if any. */
  getCheckResult(uri: string): CheckResult | undefined {
    return this.checkCache.get(uri);
  }

  /** Dispatches a single incoming JSON-RPC request or notification. */
  handleMessage(message: LspMessage): void {
    if (!message || typeof message !== 'object' || !('method' in message)) {
      return;
    }

    if ('id' in message && message.id !== undefined) {
      const response = this.handleRequest(message as LspRequest);
      this.sendResponse(response);
    } else {
      this.handleNotification(message as LspNotification);
    }
  }

  /** Handles a JSON-RPC request synchronously and returns the response object. */
  handleRequest(req: LspRequest): LspResponse {
    try {
      switch (req.method) {
        case 'initialize':
          return this.ok(req.id, this.onInitialize(req.params as Record<string, unknown> | undefined));
        case 'shutdown':
          this.shutdownRequested = true;
          return this.ok(req.id, null);
        case 'textDocument/hover':
          return this.ok(req.id, this.onHover(req.params as Record<string, unknown> | undefined));
        case 'textDocument/definition':
          return this.ok(req.id, this.onDefinition(req.params as Record<string, unknown> | undefined));
        case 'textDocument/completion':
          return this.ok(req.id, this.onCompletion(req.params as Record<string, unknown> | undefined));
        case 'textDocument/semanticTokens/full':
          return this.ok(req.id, this.onSemanticTokensFull(req.params as Record<string, unknown> | undefined));
        default:
          return this.err(req.id, LspErrorCode.MethodNotFound, `Method not found: ${req.method}`);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return this.err(req.id, LspErrorCode.InternalError, msg);
    }
  }

  /** Handles a JSON-RPC notification (no response sent; may publish diagnostics). */
  handleNotification(notif: LspNotification): void {
    const params = (notif.params ?? {}) as Record<string, unknown>;
    switch (notif.method) {
      case 'initialized':
        this.initialized = true;
        return;
      case 'exit':
        this.onExit(this.shutdownRequested ? 0 : 1);
        return;
      case 'textDocument/didOpen': {
        const td = params.textDocument as { uri: string; languageId?: string; version?: number; text: string };
        if (!td || typeof td.uri !== 'string') return;
        this.store.open(td.uri, td.languageId ?? 'dedukt', td.version ?? 1, td.text ?? '');
        this.checkAndPublish(td.uri);
        return;
      }
      case 'textDocument/didChange': {
        const td = params.textDocument as { uri: string; version?: number };
        const changes = params.contentChanges as { text: string }[] | undefined;
        if (!td || typeof td.uri !== 'string' || !changes || changes.length === 0) return;
        const latestText = changes[changes.length - 1].text;
        const doc = this.store.update(td.uri, td.version ?? 1, latestText);
        this.checkAndPublish(td.uri);
        // Re-check other open file:// documents that may import this unsaved buffer
        if (doc.filePath !== null) {
          for (const other of this.store.list()) {
            if (other.uri !== td.uri && other.filePath !== null) {
              this.checkAndPublish(other.uri);
            }
          }
        }
        return;
      }
      case 'textDocument/didSave': {
        const td = params.textDocument as { uri: string };
        if (!td || typeof td.uri !== 'string') return;
        if (typeof params.text === 'string') {
          const existing = this.store.get(td.uri);
          this.store.update(td.uri, (existing?.version ?? 0) + 1, params.text);
        }
        this.checkAndPublish(td.uri);
        return;
      }
      case 'textDocument/didClose': {
        const td = params.textDocument as { uri: string };
        if (!td || typeof td.uri !== 'string') return;
        this.store.close(td.uri);
        this.checkCache.delete(td.uri);
        this.publishDiagnostics(td.uri, []);
        return;
      }
      default:
        // Unknown notifications are ignored per LSP 3.17 specification
        return;
    }
  }

  // --------------------------------------------------------------------------
  // Request Handlers
  // --------------------------------------------------------------------------

  private onInitialize(params?: Record<string, unknown>): Record<string, unknown> {
    const initOpts = (params?.initializationOptions ?? {}) as Record<string, unknown>;
    if (typeof initOpts.proof === 'boolean') {
      this.proofMode = initOpts.proof;
    }
    if (typeof initOpts.comptime === 'boolean') {
      this.comptime = initOpts.comptime;
    }
    if (!this.rootDir) {
      if (typeof params?.rootUri === 'string') {
        this.rootDir = DocumentStore.uriToPath(params.rootUri) ?? undefined;
      } else if (typeof params?.rootPath === 'string') {
        this.rootDir = resolve(params.rootPath);
      }
    }

    return {
      capabilities: {
        textDocumentSync: {
          openClose: true,
          change: 1, // Full document sync
          save: { includeText: true },
        },
        hoverProvider: true,
        definitionProvider: true,
        completionProvider: {
          triggerCharacters: ['.', ':', '\\', '@'],
        },
        semanticTokensProvider: {
          legend: SemanticTokensEncoder.LEGEND,
          full: true,
        },
      },
      serverInfo: {
        name: 'dedukt-lsp',
        version: '0.9.3',
      },
    };
  }

  private onHover(params?: Record<string, unknown>): LspHover | null {
    const td = params?.textDocument as { uri?: string } | undefined;
    const pos = params?.position as LspPosition | undefined;
    if (!td?.uri || !pos) return null;

    const checkResult = this.ensureChecked(td.uri);
    if (!checkResult) return null;

    const info = this.engine.inspectAt(checkResult, pos.line + 1, pos.character + 1);
    if (!info) return null;

    return {
      contents: {
        kind: 'markdown',
        value: this.formatHoverMarkdown(info),
      },
      range: this.spanToRange(info.span),
    };
  }

  private onDefinition(params?: Record<string, unknown>): LspLocation | null {
    const td = params?.textDocument as { uri?: string } | undefined;
    const pos = params?.position as LspPosition | undefined;
    if (!td?.uri || !pos) return null;

    const checkResult = this.ensureChecked(td.uri);
    if (!checkResult) return null;

    const info = this.engine.inspectAt(checkResult, pos.line + 1, pos.character + 1);
    if (!info?.definitionSpan || info.definitionSpan.line < 1) return null;

    const defSpan = info.definitionSpan;
    const targetUri = this.resolveSpanUri(defSpan.file, td.uri);
    return {
      uri: targetUri,
      range: this.spanToRange(defSpan),
    };
  }

  private onCompletion(params?: Record<string, unknown>): LspCompletionItem[] {
    const td = params?.textDocument as { uri?: string } | undefined;
    const pos = params?.position as LspPosition | undefined;
    if (!td?.uri) return [];

    const doc = this.store.get(td.uri);
    const checkResult = this.ensureChecked(td.uri);
    const prefix = doc && pos ? this.extractPrefix(doc.text, pos) : '';

    const itemsByLabel = new Map<string, LspCompletionItem>();
    const add = (item: LspCompletionItem): void => {
      if (prefix.length > 0 && !item.label.startsWith(prefix)) return;
      if (!itemsByLabel.has(item.label)) {
        itemsByLabel.set(item.label, item);
      }
    };

    // 1. In-scope symbols from resolved/typed module (vars, functions, sealed types/variants, etc.)
    if (checkResult?.resolved) {
      const { resolved, typed } = checkResult;
      for (const entry of resolved.symbols.all()) {
        if (entry.kind === 'BuiltinOp') continue;
        const ty = typed?.symbolTypes.get(symbolKey(entry.sym));
        const detail = ty ? formatType(ty) : entry.kind;
        add({
          label: entry.name,
          kind: this.symbolKindToCompletionKind(entry.kind),
          detail,
        });
      }

      // 2. Active notation symbols
      for (const entry of resolved.notationPool.getActiveEntries()) {
        const sym = entry.symbol;
        const fixity = entry.fixity;
        const prec = entry.precedenceId ? ` prec ${entry.precedenceId}` : '';
        add({
          label: sym,
          kind: 24, // Operator
          detail: `notation (${fixity}${prec}) -> ${entry.target.name}`,
        });
      }
    }

    // 3. Built-in types
    for (const ty of BUILTIN_TYPES) {
      add({ label: ty, kind: 7, detail: 'built-in type' }); // Class/Type
    }

    // 4. All 31 hard keywords
    for (const kw of HARD_KEYWORDS) {
      add({ label: kw, kind: 14, detail: 'keyword' }); // Keyword
    }

    return [...itemsByLabel.values()];
  }

  private onSemanticTokensFull(params?: Record<string, unknown>): { readonly data: number[] } {
    const td = params?.textDocument as { uri?: string } | undefined;
    if (!td?.uri) return { data: [] };
    const doc = this.store.get(td.uri);
    if (!doc) return { data: [] };

    const checkResult = this.ensureChecked(td.uri);
    return {
      data: this.semanticEncoder.encode(doc.text, checkResult),
    };
  }

  // --------------------------------------------------------------------------
  // Checking & Diagnostics Publishing
  // --------------------------------------------------------------------------

  private ensureChecked(uri: string): CheckResult | null {
    const cached = this.checkCache.get(uri);
    if (cached) return cached;
    const doc = this.store.get(uri);
    if (!doc) return null;
    const result = this.checkDocument(doc);
    this.checkCache.set(uri, result);
    return result;
  }

  private checkAndPublish(uri: string): void {
    const doc = this.store.get(uri);
    if (!doc) return;

    const result = this.checkDocument(doc);
    this.checkCache.set(uri, result);

    const diags: LspDiagnostic[] = [];
    const docPath = doc.filePath;

    const pushDiag = (d: EngineDiagnostic): void => {
      // Only attach diagnostics belonging to this file (or surface cross-file errors on line 0)
      if (docPath && d.file && isAbsolute(d.file) && resolve(d.file) !== resolve(docPath)) {
        diags.push({
          range: { start: { line: 0, character: 0 }, end: { line: 0, character: 1 } },
          severity: d.severity === 'warning' ? 2 : 1,
          code: d.code,
          source: 'dedukt',
          message: `[${d.file}:${d.span.line}] ${d.message}`,
        });
        return;
      }
      diags.push({
        range: this.spanToRange(d.span),
        severity: d.severity === 'warning' ? 2 : 1,
        code: d.code,
        source: 'dedukt',
        message: d.message,
      });
    };

    for (const d of result.diagnostics) pushDiag(d);
    for (const w of result.warnings) pushDiag(w);

    this.publishDiagnostics(uri, diags);
  }

  private checkDocument(doc: OpenDocument): CheckResult {
    if (doc.filePath !== null && doc.filePath.endsWith('.dk')) {
      return this.engine.checkProject(doc.filePath, {
        rootDir: this.rootDir,
        proof: this.proofMode,
        comptime: this.comptime,
        overlays: this.store.getOverlays(),
      });
    }
    return this.engine.checkSource(doc.text, {
      file: doc.uri,
      proof: this.proofMode,
      comptime: this.comptime,
    });
  }

  private publishDiagnostics(uri: string, diagnostics: readonly LspDiagnostic[]): void {
    this.sendNotification({
      jsonrpc: '2.0',
      method: 'textDocument/publishDiagnostics',
      params: { uri, diagnostics },
    });
  }

  // --------------------------------------------------------------------------
  // Formatting & Range Utilities
  // --------------------------------------------------------------------------

  private formatHoverMarkdown(info: InspectInfo): string {
    const sections: string[] = [];
    const headerName = info.name ?? '(expression)';
    const typeSig = info.formattedType ? `${headerName} : ${info.formattedType}` : headerName;
    sections.push(`\`\`\`dedukt\n${typeSig}\n\`\`\``);

    if (info.symbolKind) {
      sections.push(`*Kind:* \`${info.symbolKind}\``);
    }

    if (info.notations.length > 0) {
      const lines = info.notations.map((n) => {
        const prec = n.precedence ? `, prec ${n.precedence}` : '';
        return `- \`${n.symbol}\` (${n.fixity}${prec}) → \`${n.target.name}\` *(from ${n.origin.name})*`;
      });
      sections.push(`**Active Notations (\`op?\`):**\n${lines.join('\n')}`);
    }

    return sections.join('\n\n');
  }

  private spanToRange(span: SourceSpan): LspRange {
    const startLine = Math.max(0, span.line - 1);
    const startChar = Math.max(0, span.col - 1);
    const endLine = Math.max(startLine, span.endLine - 1);
    let endChar = Math.max(0, span.endCol - 1);
    if (endLine === startLine && endChar <= startChar) {
      endChar = startChar + 1;
    }
    return {
      start: { line: startLine, character: startChar },
      end: { line: endLine, character: endChar },
    };
  }

  private resolveSpanUri(spanFile: string | undefined, fallbackUri: string): string {
    if (!spanFile || spanFile.startsWith('<')) return fallbackUri;
    if (spanFile.startsWith('file://')) return spanFile;
    if (isAbsolute(spanFile)) return DocumentStore.pathToUri(spanFile);
    return fallbackUri;
  }

  private extractPrefix(text: string, pos: LspPosition): string {
    const lines = text.split(/\r?\n/);
    const line = lines[pos.line] ?? '';
    const before = line.slice(0, pos.character);
    const match = /[A-Za-z_\\][A-Za-z0-9_]*$/.exec(before);
    return match ? match[0] : '';
  }

  private symbolKindToCompletionKind(kind: string): number {
    switch (kind) {
      case 'Def':
      case 'BuiltinFn':
        return 3; // Function
      case 'Val':
      case 'Mut':
      case 'Param':
        return 6; // Variable
      case 'Sealed':
      case 'Context':
      case 'BuiltinType':
      case 'TypeParam':
        return 7; // Class/Type
      case 'Enum':
        return 13; // Enum
      case 'Variant':
        return 20; // EnumMember
      default:
        return 1; // Text
    }
  }

  private ok(id: number | string, result: unknown): LspResponse {
    return { jsonrpc: '2.0', id, result };
  }

  private err(id: number | string | null, code: number, message: string): LspResponse {
    return { jsonrpc: '2.0', id, error: { code, message } };
  }

  private sendResponse(response: LspResponse): void {
    this.transport?.send(response);
  }

  private sendNotification(notification: LspNotification): void {
    this.transport?.send(notification);
  }
}
