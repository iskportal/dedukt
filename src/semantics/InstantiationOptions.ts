import type { Effect } from '../ast/index.ts';
import type { SourceSpan } from '../diagnostics/index.ts';
import type { SymbolTable } from './index.ts';
import type { SealedSumType, Type } from './index.ts';

export interface InstantiationOptions {
  readonly explicitTypeArgs?: ReadonlyMap<string, Type>;
  readonly explicitEffectArgs?: ReadonlyMap<string, ReadonlySet<Effect>>;
  readonly expectedReturnType?: Type;
  readonly expectedReturnEffects?: ReadonlySet<Effect>;
  /** Known sealed sum types in scope (used for LUB/GLB common-supertype checks). */
  readonly sealedSums?: readonly SealedSumType[];
  readonly symbols: SymbolTable;
  readonly span: SourceSpan;
}
