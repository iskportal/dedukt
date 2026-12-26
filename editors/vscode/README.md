# DeduKt for Visual Studio Code

Syntax highlighting and full LSP 3.17 Language Server integration for `.dk` files.

## Features
- **Literate `.dk` Context Highlighting:** Visually distinguishes ignored-text prose from column-1 `{ ... }` and `Name := { ... }` code contexts.
- **Full DeduKt v0.9.6 Grammar:** All 31 hard keywords, `@pure`/`@total`/`@eff` annotations, exact decimals, hex/oct/bin/float literals, multiline `"""` strings, nested `/* ... */` comments, `\macro` symbols, braced scripts `_{...}`/`^{...}`, circumfix delimiters (`|...|`, `‖...‖`, `⟨...⟩`), sequential backticks `` ` ``, and built-in types.
- **Full LSP 3.17 Integration (`src/extension.ts`):** Spawns `dedukt lsp` (native `dkc-lsp` or TypeScript `src/cli/cli.ts lsp`) over stdio with incremental sync, live diagnostics (`E1xxx`–`E7xxx`, `W1001`), rich hover (doc comments, annotations, proof status, `op?` notations), cross-file definition/typeDefinition/declaration/references/documentHighlight, context-aware completion (`.`, `:`, `@`, `\`) + resolve, signatureHelp, inlayHint, document/workspace symbols, semanticTokens v2 (`full/delta` + `range`), foldingRange, documentLink, codeLens, safe cross-file rename, codeAction quick fixes, and literate-safe formatting.

## Settings
- `dedukt.serverPath` (`string`, default `"dedukt lsp"`): Command used to spawn the DeduKt Language Server (supports native `dkc-lsp` / `dedukt lsp` or `npm run lsp`).
- `dedukt.proofMode` (`boolean`, default `false`): Enables live `DeduKt-CIC` proof-kernel verification via `initializationOptions.proof` and live `workspace/didChangeConfiguration`.
- `dedukt.comptime` (`boolean`, default `false`): Enables compile-time notation inspection (`op?`/`op??`).
- `dedukt.debounceMs` (`number`, default `50`): Debounce interval in milliseconds for live diagnostic checks.
