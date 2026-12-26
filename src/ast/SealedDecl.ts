import type { SourceSpan } from '../diagnostics/index.ts';
import type { Annotation } from './Annotation.ts';
import type { Constraint } from './Constraint.ts';
import type { GenericParam } from './GenericParam.ts';
import type { SealedVariantRef } from './SealedVariantRef.ts';

/** O9: sealed S<...> := V1 + V2 + ...; */
export interface SealedDecl {
  readonly kind: 'SealedDecl';
  readonly name: string;
  readonly isLocal: boolean;
  readonly genericParams: GenericParam[];
  readonly constraints: Constraint[];
  readonly variants: SealedVariantRef[];
  readonly annotations: Annotation[];
  readonly span: SourceSpan;
}
