import type { SourceSpan } from '../diagnostics/index.ts';

/** Directed dependency edge between two `.dk` files in the module graph. */
export interface ImportEdge {
  readonly fromFile: string;
  readonly targetPath: string;
  readonly toFile: string;
  readonly isLocal: boolean;
  readonly span: SourceSpan;
}
