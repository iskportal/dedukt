import type { Expr, FloatLit } from '../ast/index.ts';
import type { ResolvedModule } from './index.ts';
import type { ContextRecordType, ExactRational, SealedSumType, Type } from './index.ts';
import type { MaterializedInjection } from './MaterializedInjection.ts';

export interface TypedModule {
  readonly resolved: ResolvedModule;
  readonly exprTypes: Map<Expr, Type>;
  readonly symbolTypes: Map<string, Type>;
  readonly exactLiterals: Map<FloatLit, ExactRational>;
  readonly injections: Map<Expr, MaterializedInjection>;
  readonly contextTypes?: Map<string, ContextRecordType>;
  readonly sealedTypes?: Map<string, SealedSumType>;
}
