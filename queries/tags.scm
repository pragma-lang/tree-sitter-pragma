(struct_spec
  name: (_) @name) @definition.class

(union_spec
  name: (_) @name) @definition.class

(enum_spec
  name: (_) @name) @definition.class

(type_spec
  name: (_) @name) @definition.type

(protocol_spec
  name: (_) @name) @definition.interface

(const_spec
  name: (_) @name) @definition.constant

(func
  name: (_) @name) @definition.method

(type_path
  (_) @name .) @reference.type

(operator_call
  argument: (path
    (_) @name .)) @reference.constant
