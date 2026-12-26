import type { ModuleNode } from '../ast/index.ts';
import type { LoaderWarning } from './LoaderWarning.ts';
import type { UsingTargetRef } from './UsingTargetRef.ts';

/** Cached Pass-1/Pass-2 parse and lowering result for a single `.dk` file. */
export interface ParsedFileEntry {
  readonly filePath: string;
  readonly rawSource: string;
  readonly packageName: string | null;
  readonly ast: ModuleNode;
  readonly warnings: readonly LoaderWarning[];
  readonly usingTargets: readonly UsingTargetRef[];
  readonly localContextNames: ReadonlySet<string>;
}
