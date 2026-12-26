import type { Decl, GenericParam, Param, Pattern, SourceSpan, Stmt } from '../ast/index.ts';
import type { SymbolId } from './SymbolId.ts';
import type { SymbolKind } from './SymbolKind.ts';

export interface SymbolEntry {
  readonly sym: SymbolId;
  readonly name: string;
  readonly kind: SymbolKind;
  readonly isLocal: boolean;
  readonly isMut: boolean;
  readonly isCallable: boolean;
  /**
   * Normalized parameter-type signature key for overloadable functions
   * ([DECL-SCOPE-001]); null for non-function bindings/types.
   */
  readonly signatureKey: string | null;
  readonly span: SourceSpan;
  readonly declNode?: Decl | Stmt | Param | GenericParam | Pattern;
  /** Members of a Context symbol (public + local). */
  readonly members?: Map<string, SymbolEntry[]>;
  /** Public re-exports brought into a Context via non-local `using`. */
  readonly reexports?: Map<string, SymbolEntry[]>;
}
