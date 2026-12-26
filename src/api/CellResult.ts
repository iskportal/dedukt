import type { Value } from '../runtime/index.ts';
import type { EngineDiagnostic } from './EngineDiagnostic.ts';

/** Result of evaluating a single cell in a persistent `DeduktSession`. */
export interface CellResult {
  readonly ok: boolean;
  readonly value: Value | null;
  readonly formatted: string | null;
  readonly latex: string | null;
  readonly type: string | null;
  readonly stdout: readonly string[];
  readonly diagnostics: readonly EngineDiagnostic[];
  readonly warnings: readonly EngineDiagnostic[];
}
