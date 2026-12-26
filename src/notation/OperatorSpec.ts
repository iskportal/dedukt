import type { OperatorFixity } from './OperatorFixity.ts';

export interface OperatorSpec {
  readonly symbol: string;
  readonly fixity: OperatorFixity;
  /** Higher number binds tighter. */
  readonly precedence: number;
  readonly canonicalName: string;
  /** Short-circuit logical desugaring per Ch. 34.2. */
  readonly desugar?: 'and' | 'or';
}
