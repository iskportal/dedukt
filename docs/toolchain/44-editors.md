# 44. Editor Integrations

DeduKt provides first-class editor integrations in `editors/`, all wired to the unified LSP 3.17 server (`dedukt lsp` / `dkc-lsp`).

## Visual Studio Code (`editors/vscode/`)

- **Extension Client (`src/extension.ts`):** Built on `vscode-languageclient/node` over stdio. Activates automatically on `.dk` files or workspaces containing `dedukt.deps`.
- **Syntax Highlighting (`syntaxes/dedukt.tmLanguage.json`):** Full DeduKt v0.9.6 grammar distinguishing literate ignored-text prose from `{ ... }` code contexts, all 31 hard keywords, `@annotations`, `\macro` symbols, braced scripts `_{...}`/`^{...}`, circumfix delimiters (`|...|`, `‖...‖`, `⟨...⟩`), and backtick pipelines.
- **Settings (`package.json`):**
  - `dedukt.serverPath` (`string`, default `"dedukt lsp"`): Command to spawn the LSP server (set to `dkc-lsp` for direct native binary or `npm run lsp` for TypeScript dev mode).
  - `dedukt.proofMode` (`boolean`, default `false`): Toggles live `DeduKt-CIC` proof verification (forwarded live via `workspace/didChangeConfiguration`).
  - `dedukt.comptime` (`boolean`, default `false`): Enables compile-time notation inspection (`op?`/`op??`).
  - `dedukt.debounceMs` (`number`, default `50`): Edit debounce interval in milliseconds.
- **Commands:** `DeduKt: Restart Language Server` (`dedukt.restartServer`), `DeduKt: Inspect Symbol`, and `DeduKt: Show DeduKt-CIC Proof Status`.
- **Building the Extension:**
  ```bash
  cd editors/vscode
  npm install
  npm run build
  ```

## Neovim (`editors/nvim/`)

Includes `ftdetect/dedukt.lua`, `syntax/dedukt.vim`, and native `vim.lsp.start` integration in `lua/dedukt/lsp.lua`:

```lua
require('dedukt.lsp').setup({
  cmd = { 'dedukt', 'lsp' }, -- or { '/path/to/dkc-lsp' }
  proof = false,
  comptime = false,
  root_markers = { 'dedukt.deps', '.git', 'package.json' },
})
```

## JupyterLab (`editors/jupyter/`)

- **`dedukt_codemirror.ts`:** CodeMirror 6 `StreamLanguage` tokenizer (`MIME: text/x-dedukt`) supporting literate `.dk` cells, math operators, and annotations.
