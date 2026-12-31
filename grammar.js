/**
 * @file Grammar for Pragma, an encoding-neutral contract language
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const KEYWORDS = [
  'import', 'meta', 'struct', 'union', 'enum', 'const', 'type', 'protocol',
  'annotation', 'descriptor', 'buildtime', 'for', 'embed', 'reserved', 'stream',
  'list', 'map', 'reference',
  'true', 'false', 'null',
];

/** One or more `rule`, separated by commas. A trailing comma is allowed. */
const commaSep1 = rule => seq(rule, repeat(seq(',', rule)), optional(','));

/**
 * The contents of a body.
 *
 * `open` items need a delimiter unless they come last. `closed` items end in a
 * block of their own, so their delimiter is always optional. Both are lists of
 * [rule, delimiter].
 */
const items = (open, closed) => seq(
  repeat(choice(
    ...open.map(([rule, delimiter]) => seq(rule, delimiter)),
    ...closed.map(([rule, delimiter]) => seq(rule, optional(delimiter))),
  )),
  optional(choice(...open.map(([rule]) => rule))),
);

/** A body in braces that may also hold annotations and reserved entries. */
const body = ($, open, closed) => seq(
  '{',
  items(
    [[alias($._open_annotation, $.annotation), ','], [$.reserved_entry, ','], ...open],
    [[alias($._closed_annotation, $.annotation), ','], ...closed],
  ),
  '}',
);

/** `[meta] keyword Spec`, or `[meta] keyword ( {Spec} )` with docs on each spec. */
const declaration = ($, keyword, spec, documented) => seq(
  repeat($.doc_comment),
  optional('meta'),
  keyword,
  choice(spec, seq('(', repeat(choice(spec, alias(documented, spec))), ')')),
);

const documented = ($, spec) => seq(repeat1($.doc_comment), spec);

export default grammar({
  name: 'pragma',

  word: $ => $.identifier,

  extras: $ => [/\s/, $.line_comment],

  // A dot that touches the names on both sides. See src/scanner.c.
  externals: $ => [$._path_dot, $._error_sentinel],

  // Keywords are never names. Without this, tree-sitter would accept one
  // wherever the keyword itself cannot appear.
  reserved: {
    global: _ => KEYWORDS,
  },

  supertypes: $ => [$._declaration, $._type, $._value],

  rules: {
    source_file: $ => seq(
      repeat($.package_doc),
      repeat($.import_declaration),
      repeat(choice(
        $._declaration,
        alias($._open_annotation, $.annotation),
        alias($._closed_annotation, $.annotation),
      )),
    ),

    // Imports

    import_declaration: $ => seq(
      'import',
      choice($.import_spec, seq('(', repeat($.import_spec), ')')),
    ),

    import_spec: $ => seq(
      optional(field('bare', '#')),
      optional(field('alias', $._name)),
      field('path', $.string),
    ),

    // Declarations

    _declaration: $ => choice(
      $.struct_declaration,
      $.union_declaration,
      $.enum_declaration,
      $.const_declaration,
      $.type_declaration,
      $.protocol_declaration,
      $.annotation_definition,
    ),

    struct_declaration: $ => declaration($, 'struct', $.struct_spec, $._documented_struct),
    union_declaration: $ => declaration($, 'union', $.union_spec, $._documented_union),
    enum_declaration: $ => declaration($, 'enum', $.enum_spec, $._documented_enum),
    const_declaration: $ => declaration($, 'const', $.const_spec, $._documented_const),
    type_declaration: $ => declaration($, 'type', $.type_spec, $._documented_type),
    protocol_declaration: $ => declaration($, 'protocol', $.protocol_spec, $._documented_protocol),

    _documented_struct: $ => documented($, $._struct_spec),
    _documented_union: $ => documented($, $._union_spec),
    _documented_enum: $ => documented($, $._enum_spec),
    _documented_const: $ => documented($, $._const_spec),
    _documented_type: $ => documented($, $._type_spec),
    _documented_protocol: $ => documented($, $._protocol_spec),

    struct_spec: $ => $._struct_spec,
    union_spec: $ => $._union_spec,
    enum_spec: $ => $._enum_spec,
    const_spec: $ => $._const_spec,
    type_spec: $ => $._type_spec,
    protocol_spec: $ => $._protocol_spec,

    _struct_spec: $ => seq(field('name', $._name), field('body', $.struct_body)),
    _union_spec: $ => seq(field('name', $._name), field('body', $.union_body)),
    _enum_spec: $ => seq(field('name', $._name), field('body', $.enum_body)),
    _protocol_spec: $ => seq(field('name', $._name), field('body', $.protocol_body)),

    // Annotations on a const or type are a block only, because a `#` at the top
    // level always starts a package annotation.
    _const_spec: $ => seq(
      field('name', $._name),
      optional(seq(':', field('type', $._type))),
      '=',
      field('value', $._value),
      optional(field('annotations', $.annotation_block)),
    ),
    _type_spec: $ => seq(
      field('name', $._name),
      '=',
      field('type', $._type),
      optional(field('annotations', $.annotation_block)),
    ),

    // People write an `annotation`, plugins write a `descriptor`, and a
    // `descriptor annotation` is both. A `buildtime descriptor` is only for other
    // plugins and is never exported, so it cannot be an annotation too.
    annotation_definition: $ => seq(
      repeat($.doc_comment),
      choice(
        'annotation',
        seq('descriptor', optional('annotation')),
        seq('buildtime', 'descriptor'),
      ),
      'for',
      commaSep1(field('target', alias($.identifier, $.symbol_kind))),
      field('body', $.struct_body),
    ),

    // Bodies

    struct_body: $ => body(
      $,
      [[$.embed, ','], [$.field, ',']],
      [[alias($._field_with_block, $.field), ',']],
    ),
    union_body: $ => body($, [[$.arm, ',']], [[alias($._arm_with_block, $.arm), ',']]),
    enum_body: $ => body($, [[$.variant, ',']], [[alias($._variant_with_block, $.variant), ',']]),
    protocol_body: $ => body($, [[$.func, ';']], [[alias($._func_with_block, $.func), ';']]),

    reserved_entry: $ => seq('reserved', choice($.integer, $.range, $.string)),

    embed: $ => seq('embed', field('type', alias($.path, $.type_path))),

    field: $ => seq($._field, optional($._inline_annotations)),
    _field_with_block: $ => seq($._field, field('annotations', $.annotation_block)),
    _field: $ => seq(
      repeat($.doc_comment),
      field('name', $._name),
      ':',
      field('type', $._type),
      optional($._number),
    ),

    arm: $ => seq($._arm, optional($._inline_annotations)),
    _arm_with_block: $ => seq($._arm, field('annotations', $.annotation_block)),
    _arm: $ => seq(
      repeat($.doc_comment),
      field('name', $._name),
      optional(seq(':', field('type', $._type))),
      optional($._number),
    ),

    variant: $ => seq($._variant, optional($._inline_annotations)),
    _variant_with_block: $ => seq($._variant, field('annotations', $.annotation_block)),
    _variant: $ => seq(
      repeat($.doc_comment),
      field('name', $._name),
      optional($._number),
    ),

    func: $ => seq($._func, optional($._inline_annotations)),
    _func_with_block: $ => seq($._func, field('annotations', $.annotation_block)),
    _func: $ => seq(
      repeat($.doc_comment),
      field('name', $._name),
      '(',
      optional(field('input', $.payload)),
      ')',
      optional(seq('->', field('output', $.payload))),
      optional($._number),
    ),

    payload: $ => seq(optional('stream'), field('type', alias($.path, $.type_path))),

    _number: $ => seq('=', field('number', $.integer)),

    // Annotations
    //
    // Open annotations need a delimiter inside a body. Closed ones end in a
    // block and do not. Both appear in the tree as `annotation`.

    _inline_annotations: $ => repeat1(field('annotations', choice(
      alias($._open_annotation, $.annotation),
      alias($._closed_annotation, $.annotation),
    ))),

    _open_annotation: $ => seq(field('marker', $.annotation_marker), $._open_entry),
    _closed_annotation: $ => seq(
      field('marker', $.annotation_marker),
      choice(field('body', $.annotation_block), $._closed_entry),
    ),

    annotation_marker: $ => choice(
      '#', 'p#', 'x#', 'px#',
      seq(choice('p[', 'x[', 'px['), commaSep1($.mode), ']', token.immediate('#')),
    ),

    mode: $ => seq(
      optional(seq(field('module', $.identifier), '/')),
      field('name', $.identifier),
    ),

    annotation_block: $ => seq(
      '{',
      items(
        [
          [alias($._open_annotation, $.annotation), ','],
          [alias($._open_entry, $.annotation_entry), ','],
        ],
        [
          [alias($._closed_annotation, $.annotation), ','],
          [alias($._closed_entry, $.annotation_entry), ','],
        ],
      ),
      '}',
    ),

    _open_entry: $ => seq(
      field('key', $.annotation_key),
      optional(seq('=', field('value', $._value))),
    ),
    _closed_entry: $ => seq(
      field('key', $.annotation_key),
      field('body', $.annotation_block),
    ),

    annotation_key: $ => choice(
      $.string,
      seq(optional('.'), $._name, repeat(seq(alias($._path_dot, '.'), $._name))),
    ),

    // Types

    _type: $ => choice($.nullable_type, $._base_type),

    nullable_type: $ => seq('?', $._base_type),

    _base_type: $ => choice(
      alias($.path, $.type_path),
      $.list_type,
      $.map_type,
      $.reference_type,
      $.struct_type,
      $.union_type,
      $.enum_type,
    ),

    list_type: $ => seq('list', '<', field('element', $._type), '>'),

    map_type: $ => seq('map', '<', field('key', $._type), ',', field('value', $._type), '>'),

    reference_type: $ => seq(
      'reference',
      optional(seq('<', commaSep1(field('kind', alias($.identifier, $.symbol_kind))), '>')),
    ),

    struct_type: $ => seq('struct', optional(field('name', $._name)), field('body', $.struct_body)),
    union_type: $ => seq('union', optional(field('name', $._name)), field('body', $.union_body)),
    enum_type: $ => seq('enum', optional(field('name', $._name)), field('body', $.enum_body)),

    // Values

    _value: $ => choice(
      $.null,
      $.boolean,
      $.integer,
      $.decimal,
      $.string,
      $.array,
      $.object,
      $.operator_call,
    ),

    null: _ => 'null',
    boolean: _ => choice('true', 'false'),
    integer: _ => /-?(0|[1-9][0-9]*)/,
    decimal: _ => /-?(0|[1-9][0-9]*)(\.[0-9]+([eE][+-]?[0-9]+)?|[eE][+-]?[0-9]+)/,

    // One token, because `10-19` would otherwise read as `10` and `-19`.
    range: _ => /(0|[1-9][0-9]*)-(0|[1-9][0-9]*)/,

    string: $ => choice(
      seq(
        '"',
        repeat(choice(
          alias(token.immediate(prec(1, /[^"\\\x00-\x1f]+/)), $.string_content),
          $.escape_sequence,
        )),
        token.immediate('"'),
      ),
      seq(
        '\'',
        repeat(choice(
          alias(token.immediate(prec(1, /[^'\\\x00-\x1f]+/)), $.string_content),
          $.escape_sequence,
        )),
        token.immediate('\''),
      ),
    ),

    escape_sequence: _ => token.immediate(/\\(["'\\\/bfnrt]|u[0-9a-fA-F]{4})/),

    array: $ => seq('[', optional(commaSep1($._value)), ']'),

    object: $ => seq('{', optional(commaSep1($.pair)), '}'),

    pair: $ => seq(field('key', $.string), ':', field('value', $._value)),

    // `@ref(X)` and `@number(X)`. Other names are rejected by the compiler.
    operator_call: $ => seq(
      '@',
      field('operator', $.identifier),
      '(',
      field('argument', $.path),
      ')',
    ),

    // Names

    path: $ => seq($._name, repeat(seq(alias($._path_dot, '.'), $._name))),

    _name: $ => choice($.identifier, $.quoted_identifier),

    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,
    quoted_identifier: _ => /`[A-Za-z_][A-Za-z0-9_]*`/,

    // Comments. The three forms never overlap, so a misplaced `///` or `//!` is
    // an error and not an ordinary comment.

    package_doc: _ => /\/\/![^\n]*/,
    doc_comment: _ => /\/\/\/[^\n]*/,
    line_comment: _ => /\/\/([^\/!\n][^\n]*)?/,
  },
});
