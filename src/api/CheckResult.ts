import type { ModuleNode } from '../ast/index.ts';
import type { KernelVerifyResult } from '../kernel/index.ts';
import type { ProjectLoadResult } from '../loader/index.ts';
import type { ResolvedModule, TypedModule } from '../semantics/index.ts';
import type { EngineDiagnostic } from './EngineDiagnostic.ts';
import type { LineRange } from './LineRange.ts';

/** Complete non-throwing result from `checkSource` or `checkProject`. */
export interface CheckResult {
  readonly ok: boolean;
  readonly file: string;
  readonly source: string;
  readonly diagnostics: readonly EngineDiagnostic[];
  readonly warnings: readonly EngineDiagnostic[];
  readonly codeRanges: readonly LineRange[];
  readonly ignoredRanges: readonly LineRange[];
  readonly ast: ModuleNode | null;
  readonly resolved: ResolvedModule | null;
  readonly typed: TypedModule | null;
  readonly project: ProjectLoadResult | null;
  readonly kernelResult: KernelVerifyResult | null;
}
