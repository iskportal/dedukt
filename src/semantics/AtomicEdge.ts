import type { SourceSpan } from '../diagnostics/index.ts';

export interface AtomicEdge {
  readonly from: string;
  readonly to: string;
  /** Represents `from + weight <= to`, where weight can be any integer. */
  readonly weight: number;
  readonly span: SourceSpan;
}
