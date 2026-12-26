import type { SourceSpan } from '../diagnostics/index.ts';
import type { Constraint } from './Constraint.ts';
import type { TypeExpr } from './TypeExpr.ts';
import type { NotationCategory } from './NotationCategory.ts';

/** [PATL-DECL-001..003]: Metavariable extracted from a `notation` declaration. */
export interface NotationMetavar {
  readonly kind: 'NotationMetavar';
  readonly name: string;
  readonly source: 'explicit' | 'implicit';
  readonly category: NotationCategory;
  readonly typeConstraints: TypeExpr[];
  readonly propertyConstraints: TypeExpr[];
  readonly rawConstraints: Constraint[];
  readonly targetOccurrences: number;
  readonly patternOccurrences: number;
  readonly span: SourceSpan;
}
