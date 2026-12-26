/** Per-cell override options for `DeduktSession.evalCell`. */
export interface CellOptions {
  readonly proof?: boolean;
  readonly comptime?: boolean;
}
