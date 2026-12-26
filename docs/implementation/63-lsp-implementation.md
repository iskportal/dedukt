# 63. Language Server Implementation (`selfhost/dedukt/lsp.dk` & `src/lsp/`)

DeduKt maintains **dual parity implementations** of its LSP 3.17 server: a **zero-Node native server** written in DeduKt itself (`selfhost/dedukt/lsp.dk` → `build/dkc-lsp`) and a **TypeScript reference server** (`src/lsp/`).

## Native Self-Hosted LSP (`selfhost/dedukt/lsp.dk`, `lsp_main.dk`)

- **Decoupled Binary Architecture:** `lsp_main.dk` compiles into a standalone native executable `build/dkc-lsp` (using only `selfhost.scanner` and `selfhost.lexer` in-process, ~1.5s compile time), while `dkc lsp [...]` forwards stdio transparently via `execStatus` (`fork` + `execvp`). Full type-checking and `--proof` verification run via `dkc check [--proof]`, keeping `dkc`'s self-bootstrap fast and bit-identical.
- **Stdio Framing (`lspReadMessage` / `lspSendFrame`):** Uses `readStdinLine`, `readStdinExact`, `writeStdout`, and `exitProcess` backed by `runtime/c/dedukt_rt.h` (`fwrite` + `fflush`, exact UTF-8 byte `Content-Length`).
- **1-to-1 Literate Line Alignment (`lspCodeLineMask` / `lspMaskedCodeLines`):** Tracks column-1 `{ ... }` and `Name := { ... }` code-context boundaries per raw line so ignored-text prose never shifts 0-based LSP line numbers in hover, definition, references, rename, symbols, semantic tokens, folding, or formatting.
- **UTF-16 Surrogate-Pair Mapping (`lspPosToByteOffset` / `lspLineByteToU16`):** Translates between UTF-8 byte offsets in C `dk_str_t` strings and LSP 3.17 UTF-16 code-unit offsets (handling 4-byte astral math symbols such as `𝕏` = 2 UTF-16 units).
- **LKG Cache & Delta Tokens:** Maintains parallel document tables (`docUris`, `docTexts`, `docLkgTexts`, `docVersions`) plus `lastSemId`/`lastSemData` for `textDocument/semanticTokens/full/delta`.

## TypeScript Reference LSP (`src/lsp/`)

- **`JsonRpcTransport.ts`:** Raw UTF-8 `Buffer`-based `Content-Length` frame encoder/decoder with chunked stream reassembly and EOF `onClose` callback.
- **`DocumentStore.ts`:** Open document registry, `file://` URI conversion, `applyChanges` incremental sync (`change: 2`), `utf16ToCodePointCol` / `codePointToUtf16Col`, and unsaved buffer overlays for `ModuleLoader`.
- **`LspServer.ts`:** Full LSP 3.17 request/notification dispatcher backed by `DeduktEngine` (`checkSource`, `checkProject`, `inspectAt`, `findReferences`), `lastGoodCache`, module dependency-graph re-check filtering, cross-file target-URI diagnostics + `relatedInformation`, debounce timers, and `$/cancelRequest` tracking.
- **`SemanticTokensEncoder.ts`:** Scope-accurate 17-type semantic token encoder emitting `declaration` (`bit 0`), `readonly` (`bit 1`), and `documentation` (`bit 2`) modifiers, plus `encodeRange` and `computeDelta`.

## Verification

Covered by **314 automated tests** across `tests/module.test.ts` (61) and `tests/module.test.ts`–`tests/module.test.ts` (253), exercising both TypeScript and real native `build/dkc-lsp` / `build/dkc lsp` stdio subprocesses.
