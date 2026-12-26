import type { SourceSpan } from '../diagnostics/index.ts';
import type { Stmt } from './Stmt.ts';
import type { Decl } from './Decl.ts';

/** Top-level compilation unit corresponding to CoreModule in Ch. 34.2. */
export interface ModuleNode {
  readonly kind: 'Module';
  readonly pkg: string | null;
  readonly decls: Decl[];
  readonly script: Stmt[];
  readonly span: SourceSpan;
}
