import type { KernelEnv } from './index.ts';

export interface KernelVerifyResult {
  readonly env: KernelEnv;
  readonly verifiedInductives: readonly string[];
  readonly verifiedConstants: readonly string[];
}
