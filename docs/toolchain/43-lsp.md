# 43. Language Server Protocol (LSP)

```{dk-status} implemented
:profile: Core & Proof
:spec-status: Tooling (LSP 3.17)
:impl-status: Implemented in BOTH Native DeduKt (`selfhost/dedukt/lsp.dk` -> `dkc-lsp`) and TypeScript (`src/lsp/`)
```

DeduKt ships a complete **LSP 3.17** Language Server implemented in both **pure native DeduKt (`dkc-lsp`, zero Node.js)** and **TypeScript (`src/lsp/`)**, sharing identical protocol behavior over stdio JSON-RPC 2.0 (`Content-Length` UTF-8 byte framing).

## Launching

```bash
# Native zero-Node LSP
dedukt lsp [--proof] [--comptime]
dkc-lsp [--proof] [--comptime]

# TypeScript reference LSP
npm run dedukt -- lsp [--proof] [--comptime] [--debounce=50] [--root <dir>]
npm run lsp
```

## Protocol & Resilience Features

- **Strict Lifecycle Enforcement:** Rejects pre-`initialize` requests with `-32002` (`ServerNotInitialized`), post-`shutdown` requests with `-32600` (`InvalidRequest`), unknown methods with `-32601`, cancelled requests (`$/cancelRequest`) with `-32800` (`RequestCancelled`), and handles stdin EOF cleanly (`exit` code `0` after `shutdown`, `1` otherwise).
- **Incremental Document Sync (`change: 2`) & UTF-16 Safety:** Negotiates `positionEncoding: "utf-16"`, applies ordered ranged `contentChanges` incrementally, and maps astral Unicode math symbols (e.g., `𝕏`, `U+1D54F`, 2 UTF-16 code units / 4 UTF-8 bytes) accurately between LSP offsets and compiler spans.
- **Last-Known-Good (LKG) Fault Tolerance:** Retains the last valid AST/symbol snapshot per open buffer so hover, definition, completions, and highlights keep working while typing incomplete or broken syntax.
- **Diagnostics:** Exact lexical error spans (`E1002`–`E1004`), document `version` tagging, cross-file target-URI publishing with `relatedInformation` and stale diagnostic cleanup, dependency-graph-filtered re-checks on edit, and optional `--debounce=<ms>`.
- **Workspace Sync:** Supports `workspaceFolders`, `workspace/didChangeWorkspaceFolders`, live `workspace/didChangeConfiguration` (`dedukt.proofMode`, `dedukt.comptime`), and `workspace/didChangeWatchedFiles`.

## Supported LSP 3.17 Capabilities

| Category | LSP Methods | Details |
| :--- | :--- | :--- |
| **Hover & Inspection** | `textDocument/hover` | Inferred/declared signature, `<T>` generics, `@pure`/`@total` annotations, preceding `//` & `/* */` doc comments, active `op?` notations, and live `DeduKt-CIC` proof verification badge (`--proof`). |
| **Navigation** | `textDocument/definition`, `textDocument/typeDefinition`, `textDocument/declaration` | Multi-location overload jumps, `using` module file jumps, `NotationDecl` jumps, `Context`/UFCS `MemberAccess`, and type-declaration jumps for `Context`/`Sealed` types. |
| **References & Highlights** | `textDocument/references`, `textDocument/documentHighlight` | Cross-file Find All References (respecting `includeDeclaration`), skipping comments/strings, plus in-file Read (`2`) vs. Write (`3`, decl and `<-`) highlights. |
| **Completion** | `textDocument/completion`, `completionItem/resolve` | Context-aware triggers: `.` (Context fields/methods & UFCS, no keyword leakage), `:` / `->` (types only, never on `:=`), `@` (annotations), `\` (Unicode math macros e.g. `\alpha` → `α`, `\partial` → `∂`), ranked `sortText`, function call snippets (`insertTextFormat: 2`), and lazy Markdown documentation resolve. |
| **Signature Help & Inlay Hints** | `textDocument/signatureHelp`, `textDocument/inlayHint` | Active parameter tracking on `{`, `(`, `,` with nested-call depth and overload selection; inferred type hints (`kind: 1`) on unannotated bindings and parameter-name hints (`kind: 2`) on positional call arguments. |
| **Symbols & Semantic Tokens** | `textDocument/documentSymbol`, `workspace/symbol`, `textDocument/semanticTokens/full`, `full/delta`, `range` | Hierarchical `DocumentSymbol[]` (`Context` with nested field/method children, `Sealed` with variants, `Def`, `Val`/`Mut`, `Notation`), case-insensitive `workspace/symbol`, 17-type scope-accurate semantic legend with `declaration` modifier (`bit 0`), minimal `full/delta` edits, and `range` tokens. |
| **Structure & Lenses** | `textDocument/foldingRange`, `textDocument/documentLink`, `textDocument/codeLens` | Folds literate prose (`comment`), `using` import groups (`imports`), block comments, and `{ ... }` blocks (`region`); clickable `using` module links; `Inspect` / `✓ Verified (DeduKt-CIC)` CodeLenses. |
| **Refactoring & Formatting** | `textDocument/prepareRename`, `textDocument/rename`, `textDocument/codeAction`, `textDocument/formatting`, `textDocument/rangeFormatting` | Keyword/built-in/collision-guarded cross-file `WorkspaceEdit` rename; quick fixes for `W1001` (wrap in `{ ... }`), `E1006` (insert `}`), `E6003` (add `@pure @total`), `E3001` (add `using <pkg>;`), and `@pure` refactors; literate-safe formatter preserving ignored prose 100% verbatim while re-indenting code blocks (`tabSize`/`insertSpaces`) and normalizing `:=`/`<-` spacing. |
