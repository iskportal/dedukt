import type { SourceSpan } from '../ast/index.ts';
import type { Fixity } from './Fixity.ts';
import type { SymbolRef } from './SymbolRef.ts';
import type { TypeRef } from './TypeRef.ts';

export interface OperatorNotationEntry {
  readonly kind: 'OperatorNotation';
  readonly id: string;
  readonly symbol: string;
  readonly fixity: Fixity;
  readonly precedenceId: string;
  readonly target: SymbolRef;
  readonly origin: SymbolRef;
  readonly isLocal: boolean;
  readonly isCore: boolean;
  readonly parameterTypes: readonly TypeRef[];
  readonly resultType: TypeRef;
  readonly constraints: readonly TypeRef[];
  readonly span: SourceSpan;
}
