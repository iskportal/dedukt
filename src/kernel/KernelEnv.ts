import type { KConstDecl } from './KConstDecl.ts';
import type { KCompiledIndBlock } from './KCompiledIndBlock.ts';

export interface KernelEnv {
  readonly constants: ReadonlyMap<string, KConstDecl>;
  readonly inductives: ReadonlyMap<string, KCompiledIndBlock>;
  readonly familyToBlock: ReadonlyMap<string, { readonly blockName: string; readonly familyIndex: number }>;
  readonly conToBlock: ReadonlyMap<
    string,
    { readonly blockName: string; readonly familyName: string; readonly conIndex: number }
  >;
}
