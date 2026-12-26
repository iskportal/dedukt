import * as vscode from 'vscode';
import {
  LanguageClient,
  TransportKind,
  type LanguageClientOptions,
  type ServerOptions,
} from 'vscode-languageclient/node';

let client: LanguageClient | undefined;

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
    documentSelector: [{ scheme: 'file', language: 'dedukt' }, { scheme: 'untitled', language: 'dedukt' }],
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
