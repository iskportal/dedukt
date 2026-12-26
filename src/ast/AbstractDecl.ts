import type { SourceSpan } from '../diagnostics/index.ts';
import type { Annotation } from './Annotation.ts';
import type { Constraint } from './Constraint.ts';
import type { GenericParam } from './GenericParam.ts';

export interface AbstractDecl {
  readonly kind: 'AbstractDecl';
  readonly names: string[];
  readonly isLocal: boolean;
  readonly isMut: boolean;
  readonly genericParams: GenericParam[];
  readonly constraints: Constraint[];
  readonly annotations: Annotation[];
  readonly span: SourceSpan;
}
