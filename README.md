# tree-sitter-pragma

[Tree-sitter](https://tree-sitter.github.io) grammar for Pragma, following the [language spec](https://claude.ai/artifact/QodqaQ2fX5cvAT5GtSvJZu). It parses `.pragma` files and `pragma.mod`.

The generated parser uses ABI 15, so it needs tree-sitter 0.25 or later.

## Development

Install the [tree-sitter CLI](https://tree-sitter.github.io/tree-sitter/creating-parsers/1-getting-started.html), for example with `cargo install tree-sitter-cli`. After editing `grammar.js` or `src/scanner.c`, regenerate and test:

```sh
tree-sitter generate
tree-sitter test
tree-sitter parse examples/accounts.pragma
```

Commit everything in `src/`, because editors build from it.

| Path | Contents |
| --- | --- |
| `grammar.js` | The grammar |
| `src/scanner.c` | Matches the dot in a path, which must touch the names on both sides |
| `queries/` | Highlights, folds, indents and tags |
| `indent/` | Auto-indent for Neovim |
| `test/corpus/` | Syntax trees, and `errors.txt` for input that must be rejected |
| `test/highlight/` | Highlighting tests |
| `bindings/` | Generated bindings for C, Go, Node, Rust and Zig |

## Neovim

Build the parser into a directory on the runtime path, and copy the queries and the indent file next to it:

```sh
site=~/.local/share/nvim/site
mkdir -p $site/parser $site/queries/pragma $site/indent
tree-sitter build -o $site/parser/pragma.so
cp queries/*.scm $site/queries/pragma/
cp indent/pragma.lua $site/indent/
```

Then add this to `init.lua`:

```lua
vim.filetype.add({
  extension = { pragma = 'pragma' },
  filename = { ['pragma.mod'] = 'pragma' },
})

vim.api.nvim_create_autocmd('FileType', {
  pattern = 'pragma',
  callback = function()
    vim.treesitter.start()
    vim.bo.commentstring = '// %s'
    vim.bo.expandtab = true
    vim.bo.shiftwidth = 3
    vim.bo.softtabstop = 3
    vim.wo.foldmethod = 'expr'
    vim.wo.foldexpr = 'v:lua.vim.treesitter.foldexpr()'
  end,
})
```

`indent/pragma.lua` indents new lines inside `{ }`, `( )` and `[ ]`, by whatever `shiftwidth` is set to. It needs no plugins. `queries/indents.scm` is an alternative for nvim-treesitter.

## Syntax tree

- Every declaration holds one or more specs: `struct_declaration` contains a `struct_spec`, and a group such as `struct ( ... )` contains several.
- `annotation_definition` covers all four kinds: `annotation`, `descriptor`, `descriptor annotation` and `buildtime descriptor`. The keywords are anonymous nodes, so `(annotation_definition "buildtime")` matches only the last kind.
- `field`, `arm`, `variant` and `func` are the members. Their annotations are in the `annotations` field, as `annotation` nodes or one `annotation_block`.
- `type_path` is a path used as a type, including built-in types such as `u64`. `path` is the argument of `@ref` or `@number`.
- `_declaration`, `_type` and `_value` are supertypes, so a query can match any of their members at once.

The parser checks syntax only. The compiler still has to reject, among others, unknown `@` operators, `meta type`, `meta protocol`, docs on a group, and numbers or widths out of range.
