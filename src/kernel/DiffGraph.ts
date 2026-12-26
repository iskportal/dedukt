export interface DiffGraph {
  readonly idxOf: ReadonlyMap<string, number>;
  readonly dist: readonly (readonly number[])[];
}
