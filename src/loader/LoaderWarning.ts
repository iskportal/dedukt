import type { DiagnosticCode } from '../diagnostics/index.ts';

/** Diagnostic warning (e.g. `W1001`) emitted while scanning or loading a `.dk` file. */
export interface LoaderWarning {
  readonly file: string;
  readonly code: DiagnosticCode;
  readonly message: string;
  readonly line: number;
}
