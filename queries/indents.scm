; Uses the capture names of nvim-treesitter.
[
  (struct_body)
  (union_body)
  (enum_body)
  (protocol_body)
  (annotation_block)
  (array)
  (object)
] @indent.begin

; Groups, such as `struct ( ... )`
(import_declaration
  "(") @indent.begin

(struct_declaration
  "(") @indent.begin

(union_declaration
  "(") @indent.begin

(enum_declaration
  "(") @indent.begin

(const_declaration
  "(") @indent.begin

(type_declaration
  "(") @indent.begin

(protocol_declaration
  "(") @indent.begin

[
  ")"
  "]"
  "}"
] @indent.branch @indent.end

[
  (line_comment)
  (doc_comment)
  (package_doc)
] @indent.ignore
