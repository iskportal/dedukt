import type { Value } from '../runtime/index.ts';
import type { EngineDiagnostic } from './EngineDiagnostic.ts';

/** Result of rendering a `.dk` document to LaTeX (`.tex`). */
export interface TexRenderResult {
  readonly ok: boolean;
  readonly tex: string;
  readonly diagnostics: readonly EngineDiagnostic[];
  readonly warnings: readonly EngineDiagnostic[];
  readonly evaluatedValue: Value | null;
  readonly evaluatedLatex: string | null;
}
