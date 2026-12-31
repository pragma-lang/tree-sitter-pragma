; No two patterns capture the same node, because editors disagree on whether the
; first or the last match wins.
; Comments
(line_comment) @comment

[
  (doc_comment)
  (package_doc)
] @comment.documentation

; Keywords
[
  "import"
  "meta"
  "struct"
  "union"
  "enum"
  "const"
  "type"
  "protocol"
  "annotation"
  "descriptor"
  "buildtime"
  "for"
  "embed"
  "reserved"
  "stream"
  "list"
  "map"
  "reference"
] @keyword

; Declared names
(import_spec
  alias: (_) @module)

(struct_spec
  name: (_) @type)

(union_spec
  name: (_) @type)

(enum_spec
  name: (_) @type)

(type_spec
  name: (_) @type)

(protocol_spec
  name: (_) @type)

(const_spec
  name: (_) @constant)

(struct_type
  name: (_) @type)

(union_type
  name: (_) @type)

(enum_type
  name: (_) @type)

(field
  name: (_) @property)

(arm
  name: (_) @property)

(variant
  name: (_) @constant)

(func
  name: (_) @function)

; Types
;
; Built-in type names are not keywords, so they are told apart by their text.
((type_path
  .
  (identifier) @type.builtin .)
  (#match? @type.builtin "^(bool|string|bytes|any|[iu][0-9]+|f16|f32|f64)$"))

((type_path
  .
  (identifier) @type .)
  (#not-match? @type "^(bool|string|bytes|any|[iu][0-9]+|f16|f32|f64)$"))

(type_path
  .
  (quoted_identifier) @type .)

(type_path
  (_) @module
  .
  (_))

(type_path
  (_)
  .
  (_) @type .)

(symbol_kind) @type.builtin

; Annotations
(annotation_marker) @attribute

(annotation_key
  (identifier) @attribute)

(annotation_key
  (quoted_identifier) @attribute)

(mode
  name: (_) @constant)

(mode
  module: (_) @module)

; Values
(operator_call
  "@" @function.builtin
  operator: (_) @function.builtin)

(path
  (_) @variable)

(string) @string

(escape_sequence) @string.escape

[
  (integer)
  (decimal)
  (range)
] @number

[
  (boolean)
  (null)
] @constant.builtin

; Punctuation
[
  "="
  "->"
  "?"
] @operator

[
  ","
  ";"
  ":"
  "."
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
  "<"
  ">"
] @punctuation.bracket
