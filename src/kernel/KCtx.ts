import type { KCtxEntry } from './KCtxEntry.ts';

/**
 * Local typing context `Γ` stored head-first (index 0 = innermost binding),
 * matching `List Tm` in `lean/DeduKt/Kernel.lean`.
 */
export type KCtx = readonly KCtxEntry[];
