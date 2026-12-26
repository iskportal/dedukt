import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeArg } from './TypeArg.ts';

export interface NamedType {
  readonly kind: 'NamedType';
  /** Qualified name segments, e.g. ['Int64'] or ['std', 'Option']. */
  readonly name: string[];
  readonly typeArgs: TypeArg[];
  readonly span: SourceSpan;
}
