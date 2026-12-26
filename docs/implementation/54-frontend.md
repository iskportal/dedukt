# 54. Frontend (`src/frontend/`, `src/ast/`)

Implements the literate `.dk` ignored-text scanner (`Scan.ts`, `W1001`), lexical classifier (`lexcheck.ts`), ANTLR4-generated Pass-1 parser, and `CoreLowerer.ts` producing discriminated-union Canonical AST nodes (`src/ast/`). Unimplemented spec constructs explicitly raise `UnsupportedNodeError`.
