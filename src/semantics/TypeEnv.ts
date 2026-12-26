import type { SymbolId } from './index.ts';
import type { Type } from './index.ts';

export interface TypeEnv {
  readonly types: Map<string, Type>;
  readonly returnType: Type | null;
  readonly enclosingContextSym: SymbolId | null;
  /** Current quotation nesting depth (0 = runtime stage; >0 = inside quote). */
  readonly quoteDepth?: number;
}
