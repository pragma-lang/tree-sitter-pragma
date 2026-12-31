-- Indentation for Pragma files in Neovim.
--
-- This reads brackets from the text and not the syntax tree, because the tree
-- is incomplete just after you open a scope, which is when indenting matters.

if vim.b.did_indent then
  return
end
vim.b.did_indent = 1

-- A line that starts with one of these in the first column is at the top level,
-- so the search never has to go further back than the current declaration.
local TOP_LEVEL = {
  import = true, meta = true, struct = true, union = true, enum = true,
  const = true, type = true, protocol = true, annotation = true,
  descriptor = true, buildtime = true,
}

local function get_line(lnum)
  return vim.api.nvim_buf_get_lines(0, lnum - 1, lnum, false)[1] or ''
end

--- The brackets in a line, in order, leaving out those in strings and comments.
local function brackets(line)
  local found = {}
  local i = 1
  while i <= #line do
    local c = line:sub(i, i)
    if c == '"' or c == "'" then
      i = i + 1
      while i <= #line and line:sub(i, i) ~= c do
        i = i + (line:sub(i, i) == '\\' and 2 or 1)
      end
    elseif line:sub(i, i + 1) == '//' then
      break
    elseif c:match('[%[%](){}]') then
      found[#found + 1] = c
    end
    i = i + 1
  end
  return found
end

--- One level deeper than the line that opened the scope around this one. A line
--- that starts with a closing bracket lines up with the opening line instead.
function _G.PragmaIndent()
  local lnum = vim.v.lnum
  local closes = get_line(lnum):match('^%s*[%])}]') ~= nil
  local depth = 0

  for l = lnum - 1, 1, -1 do
    local line = get_line(l)
    local found = brackets(line)
    for i = #found, 1, -1 do
      if found[i]:match('[%])}]') then
        depth = depth + 1
      elseif depth > 0 then
        depth = depth - 1
      else
        return vim.fn.indent(l) + (closes and 0 or vim.fn.shiftwidth())
      end
    end
    if TOP_LEVEL[line:match('^%a+')] then
      return 0
    end
  end
  return 0
end

vim.bo.indentexpr = 'v:lua.PragmaIndent()'
-- Unlike the default, this leaves out `0#`, which would move annotations.
vim.bo.indentkeys = '0{,0},0),0],!^F,o,O'
vim.bo.autoindent = true
vim.b.undo_indent = 'setlocal indentexpr< indentkeys< autoindent<'
