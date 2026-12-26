import type { SourceSpan } from '../ast/index.ts';

export interface PrecedenceNode {
  /** Globally unique precedence identifier (e.g. 'Core.Mul', 'LinAlg.Cross'). */
  readonly id: string;
  /** Human-readable precedence name (e.g. 'Mul', 'Cross'). */
  readonly name: string;
  /** Precedence IDs that this precedence binds strictly tighter than (this > other). */
  readonly higher: readonly string[];
  /** Precedence IDs that this precedence binds strictly looser than (this < other). */
  readonly lower: readonly string[];
  readonly span: SourceSpan;
}
