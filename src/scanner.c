#include "tree_sitter/parser.h"

enum TokenType {
  PATH_DOT,
  ERROR_SENTINEL,
};

void *tree_sitter_pragma_external_scanner_create(void) { return NULL; }

void tree_sitter_pragma_external_scanner_destroy(void *payload) { (void)payload; }

unsigned tree_sitter_pragma_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_pragma_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

static bool starts_name(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_' || c == '`';
}

// Matches a `.` that touches the names on both sides. A regular token cannot
// check the character after the dot without also giving up on keyword checks
// for the name that follows.
bool tree_sitter_pragma_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  (void)payload;

  // Every symbol is valid during error recovery. Leave that to the main lexer.
  if (valid_symbols[ERROR_SENTINEL] || !valid_symbols[PATH_DOT]) return false;

  if (lexer->lookahead != '.') return false;
  lexer->advance(lexer, false);
  lexer->mark_end(lexer);
  if (!starts_name(lexer->lookahead)) return false;

  lexer->result_symbol = PATH_DOT;
  return true;
}
