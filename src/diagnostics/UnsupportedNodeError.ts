import type { SourceSpan } from './SourceSpan.ts';
import { formatSpan } from './diagnostics.ts';

/**
 * Thrown by M1 lowering whenever a valid Pass-1 parse tree contains a construct
 * outside the M1 minimal Core subset. Never silently drop nodes.
 */
export class UnsupportedNodeError extends Error {
  readonly nodeKind: string;
  readonly span: SourceSpan;

  constructor(nodeKind: string, span: SourceSpan, detail?: string) {
    const suffix = detail ? ` (${detail})` : '';
    super(`Unsupported construct in M1 lowering: ${nodeKind}${suffix} at ${formatSpan(span)}`);
    this.name = 'UnsupportedNodeError';
    this.nodeKind = nodeKind;
    this.span = span;
  }
}
