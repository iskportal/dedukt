-- DeduKt Language Server integration for Neovim (native vim.lsp.start)
local M = {}

--- Configures automatic LSP attachment for `dedukt` (.dk) buffers.
--- Works with both the native zero-Node binary (`dedukt lsp` / `dkc-lsp`) and the TypeScript server.
---@param opts? { cmd?: string[], proof?: boolean, comptime?: boolean, root_markers?: string[], on_attach?: fun(client, bufnr) }
function M.setup(opts)
  opts = opts or {}
  local cmd = opts.cmd or { 'dedukt', 'lsp' }
  local proof = opts.proof == true
  local comptime = opts.comptime == true
  local root_markers = opts.root_markers or { 'dedukt.deps', '.git', 'package.json' }

  local group = vim.api.nvim_create_augroup('DeduktLsp', { clear = true })
  vim.api.nvim_create_autocmd('FileType', {
    group = group,
    pattern = 'dedukt',
    callback = function(args)
      local bufname = vim.api.nvim_buf_get_name(args.buf)
      local found = vim.fs.find(root_markers, { upward = true, path = bufname })[1]
      local root_dir = found and vim.fs.dirname(found) or vim.fs.dirname(bufname)

      vim.lsp.start({
        name = 'dedukt-lsp',
        cmd = cmd,
        root_dir = root_dir,
        init_options = {
          proof = proof,
          comptime = comptime,
        },
        on_attach = opts.on_attach,
      })
    end,
  })
end

return M
