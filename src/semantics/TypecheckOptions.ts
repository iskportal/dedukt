import type { TypedModule } from './TypedModule.ts';

export interface TypecheckOptions {
  /** 'core' (default) allows direct local capture in quote; 'proof' enforces [KERN-QUOTE-002] (E6003). */
  readonly profile?: 'core' | 'proof';
  /** Allow compile-time-only inspection (`op?`/`op??`); false emits E4053 ([NOT-INSP-002]). */
  readonly allowCompileTimeInspection?: boolean;
  /** Already type-checked imported modules in topological order (M17). */
  readonly importedModules?: readonly TypedModule[];
}
