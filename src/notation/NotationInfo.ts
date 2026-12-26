import type { Fixity } from './Fixity.ts';
import type { SymbolRef } from './SymbolRef.ts';

/** [NOT-INSP-001]: Summary entry returned by `op?` (`List<NotationInfo>`). */
export interface NotationInfo {
  readonly symbol: string;
  readonly fixity: Fixity;
  readonly precedence: string;
  readonly target: SymbolRef;
  readonly origin: SymbolRef;
}
