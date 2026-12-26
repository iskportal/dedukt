import type { SourceSpan } from '../diagnostics/index.ts';
import type { Annotation } from './Annotation.ts';
import type { GenericParam } from './GenericParam.ts';
import type { Expr } from './Expr.ts';
import type { NotationMetavar } from './NotationMetavar.ts';

/**
 * [PATL-DECL-001..003], O6, O13.5:
 * Surface-interface notation declaration mapping a surface pattern (right)
 * to a canonical target expression (left), with optional compile-time guard.
 */
export interface NotationDecl {
  readonly kind: 'NotationDecl';
  readonly isLocal: boolean;
  readonly genericParams: GenericParam[];
  readonly metavars: NotationMetavar[];
  readonly patternConstants: string[];
  readonly target: Expr;
  readonly pattern: Expr;
  readonly guard: Expr | null;
  readonly annotations: Annotation[];
  readonly span: SourceSpan;
}
