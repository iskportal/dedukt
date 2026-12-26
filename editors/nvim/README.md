# DeduKt for Neovim

Native filetype detection, syntax highlighting, and LSP client configuration for `.dk` files.

## Installation
Add `editors/nvim` to your Neovim runtimepath (e.g. via `lazy.nvim`):

```lua
{
  dir = '/path/to/dedukt/editors/nvim',
  ft = 'dedukt',
  config = function()
    require('dedukt.lsp').setup({
      cmd = { 'tsx', '/path/to/dedukt/src/lsp/lsp_main.ts' },
      proof = false, -- set true to enable live DeduKt-CIC proof checking
    })
  end,
}
```
