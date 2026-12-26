import type { KernelEnv } from './index.ts';
import type { KernelCheckOptions, KernelUnivCtx } from './index.ts';

export interface BridgeState {
  env: KernelEnv;
  readonly univ: KernelUnivCtx;
  readonly options: KernelCheckOptions;
  /** Maps bare variant/constructor name -> { indName, conName, arity } for sealed/context types. */
  readonly ctorLookup: Map<string, { readonly indName: string; readonly conName: string; readonly arity: number }>;
  /** Pending inductive names currently being lowered (for self-references in sealed declarations). */
  readonly pendingInds: Set<string>;
}
