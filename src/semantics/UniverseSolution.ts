// ============================================================================
// Solver Output
// ============================================================================

export interface UniverseSolution {
  /** Least integer level assignment for every variable (and normalized classes). */
  readonly values: ReadonlyMap<string, number>;
  /** Equivalence classes of variables equated by zero-weight cycles (`u = v`). */
  readonly equatedClasses: readonly (readonly string[])[];
  /** Representative variable name for each variable (same rep iff equated). */
  readonly representative: ReadonlyMap<string, string>;
  /** Universe parameters retained for generalization ([UNIV-INF-004]). */
  readonly generalizedParams: readonly string[];
  /** Simplified atomic constraints among generalized parameters. */
  readonly generalizedConstraints: readonly {
    readonly from: string;
    readonly to: string;
    readonly weight: number;
  }[];
}
