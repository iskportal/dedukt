import type { SourceSpan } from '../diagnostics/index.ts';
import type { Annotation } from './Annotation.ts';
import type { Constraint } from './Constraint.ts';
import type { GenericParam } from './GenericParam.ts';
import type { Stmt } from './Stmt.ts';
import type { Decl } from './Decl.ts';

export interface ContextDecl {
  readonly kind: 'ContextDecl';
  readonly name: string;
  readonly isLocal: boolean;
  readonly genericParams: GenericParam[];
  readonly constraints: Constraint[];
  readonly members: (Decl | Stmt)[];
  readonly annotations: Annotation[];
  readonly span: SourceSpan;
}
