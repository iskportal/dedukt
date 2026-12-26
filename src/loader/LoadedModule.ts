import type { ModuleNode } from '../ast/index.ts';
import type { ResolvedModule, TypedModule } from '../semantics/index.ts';
import type { LoaderWarning } from './LoaderWarning.ts';
import type { ModuleId } from './ModuleId.ts';

/** Fully parsed, elaborated, resolved, and type-checked `.dk` module. */
export interface LoadedModule {
  readonly id: ModuleId;
  readonly filePath: string;
  readonly packageName: string;
  readonly rawSource: string;
  readonly ast: ModuleNode;
  readonly resolved: ResolvedModule;
  readonly typed: TypedModule;
  readonly warnings: readonly LoaderWarning[];
  readonly dependencies: readonly string[];
}
