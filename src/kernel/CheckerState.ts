import type { KernelEnv } from './index.ts';
import type { KernelUnivCtx } from './KernelUnivCtx.ts';

export interface CheckerState {
  readonly env: KernelEnv;
  readonly univ: KernelUnivCtx;
  fuel: number;
  readonly maxFuel: number;
}
