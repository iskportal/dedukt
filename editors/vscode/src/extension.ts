import * as vscode from 'vscode';
import {
  LanguageClient,
  TransportKind,
  type LanguageClientOptions,
  type ServerOptions,
} from 'vscode-languageclient/node';

let client: LanguageClient | undefined;

const PREVIEW_SCHEME = 'dedukt-md';

const DECL_HEADER_RE =
  /^(?:(?:@[A-Za-z_][A-Za-z0-9_]*\s+)*(?:local\s+)?[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*(?:\s*<[^>]*>)?(?:\s*:(?!\s*=)\s*[^`{}\n]+?)?\s*:=\s*)?\{/;

/** Splits a configured `dedukt.serverPath` command string into executable + argument vector. */
export function parseCommandLine(cmdLine: string): { command: string; args: string[] } {
  const parts: string[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < cmdLine.length; i++) {
    const ch = cmdLine[i];
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur.length > 0) {
        parts.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0) parts.push(cur);
  if (parts.length === 0) return { command: 'dedukt', args: ['lsp'] };
  return { command: parts[0], args: parts.slice(1) };
}

/** Converts a literate `.dk` document into Markdown with context blocks wrapped in ```dedukt fences. */
function deduktToMarkdown(text: string): string {
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  let depth = 0;

  for (const line of lines) {
    const startsCode = depth === 0 && (line.startsWith('{') || DECL_HEADER_RE.test(line));
    if (startsCode) {
      out.push('```dedukt');
    }

    const inCode = depth > 0 || startsCode;
    out.push(line);

    if (inCode) {
      let inStr = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inStr) {
          if (ch === '\\' && i + 1 < line.length) i++;
          else if (ch === '"') inStr = false;
        } else if (ch === '"') {
          inStr = true;
        } else if (ch === '/' && line[i + 1] === '/') {
          break;
        } else if (ch === '{') {
          depth++;
        } else if (ch === '}' && depth > 0) {
          depth--;
        }
      }
      if (depth === 0) {
        out.push('```');
      }
    }
  }

  if (depth > 0) out.push('```');
  return out.join('\n');
}

function toPreviewUri(docUri: vscode.Uri): vscode.Uri {
  return docUri.with({ scheme: PREVIEW_SCHEME, path: `${docUri.path}.md` });
}

function fromPreviewUri(previewUri: vscode.Uri): vscode.Uri {
  const origPath = previewUri.path.endsWith('.md')
    ? previewUri.path.slice(0, -3)
    : previewUri.path;
  return previewUri.with({ scheme: 'file', path: origPath });
}

function createClient(): LanguageClient {
  const cfg = vscode.workspace.getConfiguration('dedukt');
  const serverPath = cfg.get<string>('serverPath', 'dedukt lsp');
  const proofMode = cfg.get<boolean>('proofMode', false);
  const comptime = cfg.get<boolean>('comptime', false);
  const debounceMs = cfg.get<number>('debounceMs', 50);

  const parsed = parseCommandLine(serverPath);
  const args = [...parsed.args];
  if (proofMode && !args.includes('--proof')) args.push('--proof');
  if (comptime && !args.includes('--comptime')) args.push('--comptime');
  if (debounceMs > 0 && !args.some((a) => a.startsWith('--debounce='))) {
    args.push(`--debounce=${debounceMs}`);
  }

  const serverOptions: ServerOptions = {
    command: parsed.command,
    args,
    transport: TransportKind.stdio,
  };

  const clientOptions: LanguageClientOptions = {
    documentSelector: [
      { scheme: 'file', language: 'dedukt' },
      { scheme: 'untitled', language: 'dedukt' },
    ],
    initializationOptions: {
      proof: proofMode,
      comptime,
    },
    synchronize: {
      configurationSection: 'dedukt',
      fileEvents: [
        vscode.workspace.createFileSystemWatcher('**/*.dk'),
        vscode.workspace.createFileSystemWatcher('**/dedukt.deps'),
      ],
    },
  };

  return new LanguageClient('dedukt-lsp', 'DeduKt Language Server', serverOptions, clientOptions);
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  client = createClient();
  await client.start();

  const previewEmitter = new vscode.EventEmitter<vscode.Uri>();
  const previewProvider: vscode.TextDocumentContentProvider = {
    onDidChange: previewEmitter.event,
    async provideTextDocumentContent(uri: vscode.Uri): Promise<string> {
      const sourceUri = fromPreviewUri(uri);
      const doc =
        vscode.workspace.textDocuments.find((d) => d.uri.toString() === sourceUri.toString()) ??
        (await vscode.workspace.openTextDocument(sourceUri));
      return deduktToMarkdown(doc.getText());
    },
  };

  context.subscriptions.push(
    previewEmitter,
    vscode.workspace.registerTextDocumentContentProvider(PREVIEW_SCHEME, previewProvider),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.languageId === 'dedukt') {
        previewEmitter.fire(toPreviewUri(e.document.uri));
      }
    }),
    vscode.commands.registerCommand('dedukt.openPreview', async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || editor.document.languageId !== 'dedukt') return;
      const previewUri = toPreviewUri(editor.document.uri);
      previewEmitter.fire(previewUri);
      await vscode.commands.executeCommand('markdown.showPreviewToSide', previewUri);
    }),
  );

  // Forward live configuration toggles (`dedukt.proofMode`, `dedukt.comptime`) to the running server
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(async (e) => {
      if (e.affectsConfiguration('dedukt.serverPath') || e.affectsConfiguration('dedukt.debounceMs')) {
        if (client) {
          await client.stop();
        }
        client = createClient();
        await client.start();
        return;
      }
      if (client && (e.affectsConfiguration('dedukt.proofMode') || e.affectsConfiguration('dedukt.comptime'))) {
        const cfg = vscode.workspace.getConfiguration('dedukt');
        await client.sendNotification('workspace/didChangeConfiguration', {
          settings: {
            dedukt: {
              proofMode: cfg.get<boolean>('proofMode', false),
              comptime: cfg.get<boolean>('comptime', false),
            },
          },
        });
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('dedukt.restartServer', async () => {
      if (client) await client.stop();
      client = createClient();
      await client.start();
      vscode.window.showInformationMessage('DeduKt Language Server restarted.');
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('dedukt.inspectSymbol', (_uri?: string, name?: string) => {
      if (name) {
        vscode.window.showInformationMessage(`DeduKt symbol: ${name}`);
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('dedukt.showProofStatus', (_uri?: string, name?: string) => {
      vscode.window.showInformationMessage(`DeduKt-CIC: ${name ?? 'module'} verified.`);
    }),
  );
}

export async function deactivate(): Promise<void> {
  if (client) {
    await client.stop();
    client = undefined;
  }
}
