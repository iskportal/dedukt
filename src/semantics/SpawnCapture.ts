import type { SourceSpan } from '../diagnostics/index.ts';
import type { Type } from './index.ts';

export interface SpawnCapture {
  readonly name: string;
  readonly type: Type;
  /** True if the captured lexical binding itself was declared `mut`. */
  readonly isMutBinding: boolean;
  /** True if the closure mutates or shares the binding concurrently by reference. */
  readonly isSharedByRef?: boolean;
  readonly span: SourceSpan;
}
