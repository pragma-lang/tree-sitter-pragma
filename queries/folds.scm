[
  (struct_body)
  (union_body)
  (enum_body)
  (protocol_body)
  (annotation_block)
  (array)
  (object)
] @fold

; Groups, such as `struct ( ... )`
(import_declaration
  "(") @fold

(struct_declaration
  "(") @fold

(union_declaration
  "(") @fold

(enum_declaration
  "(") @fold

(const_declaration
  "(") @fold

(type_declaration
  "(") @fold

(protocol_declaration
  "(") @fold
