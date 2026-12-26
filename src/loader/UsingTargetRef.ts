import type { SourceSpan } from '../diagnostics/index.ts';

/** Extracted `using` target reference inside a parsed `.dk` file. */
export interface UsingTargetRef {
  readonly dottedPath: string;
  readonly isLocal: boolean;
  readonly span: SourceSpan;
}
