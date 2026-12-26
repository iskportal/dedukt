import type { SchedulerPolicy } from '../concurrency/index.ts';
import type { TypedModule } from '../semantics/index.ts';
import type { Value } from './Value.ts';

// ============================================================================
// Public Entry Point
// ============================================================================

export interface EvalOptions {
  /** Maximum abstract machine transitions before aborting (default 100_000). */
  readonly stepLimit?: number;
  /** Optional external bindings keyed by symbol name (for scripts/tests). */
  readonly initialBuiltins?: ReadonlyMap<string, Value>;
  /** Deterministic scheduler PRNG seed (default `1`). */
  readonly schedulerSeed?: number;
  /** Cooperative scheduler policy (default `'round-robin'`). */
  readonly schedulerPolicy?: SchedulerPolicy;
  /** Steps per task turn before cooperative yield (default `1`). */
  readonly schedulerQuantum?: number;
  /** Whether to record scheduler trace events (default `false`). */
  readonly recordSchedulerTrace?: boolean;
  /** Imported typed modules in topological order, initialized once before entry (M17). */
  readonly importedModules?: readonly TypedModule[];
  /** Optional CLI arguments exposed to `dedukt.sys.args()`. */
  readonly argv?: readonly string[];
}
