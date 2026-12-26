import type { DiagnosticCode, DiagnosticSeverity, SourceSpan } from '../diagnostics/index.ts';

/** Structured diagnostic returned by the Shared Engine API (never thrown for user errors). */
export interface EngineDiagnostic {
  readonly code: DiagnosticCode | 'RUNTIME' | 'UNSUP' | 'INTERNAL';
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly span: SourceSpan;
  readonly file: string;
}
