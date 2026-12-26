import type { Expr, SourceSpan } from '../ast/index.ts';
import type { InjectionId } from './index.ts';
import type { SealedSumType, Type } from './index.ts';

// ============================================================================
// Type Checker Output
// ============================================================================

export interface MaterializedInjection {
  readonly kind: 'InjectExpr';
  readonly injection: InjectionId;
  readonly variantType: Type;
  readonly parentType: SealedSumType;
  readonly expr: Expr;
  readonly span: SourceSpan;
}
