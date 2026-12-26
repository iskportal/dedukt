import type { SourceSpan } from '../diagnostics/index.ts';
import type { Decl } from './Decl.ts';

export interface DeclStmt {
  readonly kind: 'DeclStmt';
  readonly decl: Decl;
  readonly span: SourceSpan;
}
