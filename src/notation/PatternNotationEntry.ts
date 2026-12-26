import type { NotationDecl, SourceSpan } from '../ast/index.ts';
import type { Fixity } from './Fixity.ts';
import type { SymbolRef } from './SymbolRef.ts';
import type { TypeRef } from './TypeRef.ts';

export interface PatternNotationEntry {
  readonly kind: 'PatternNotation';
  readonly id: string;
  readonly symbol: string;
  readonly fixity: Fixity;
  readonly precedenceId: string | null;
  readonly target: SymbolRef;
  readonly origin: SymbolRef;
  readonly isLocal: boolean;
  readonly decl: NotationDecl;
  readonly parameterTypes: readonly TypeRef[];
  readonly resultType: TypeRef;
  readonly constraints: readonly TypeRef[];
  readonly span: SourceSpan;
}
