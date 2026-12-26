export interface AtomicTerm {
  /** Variable name or ZERO_NODE. */
  readonly base: string;
  readonly offset: number;
}
