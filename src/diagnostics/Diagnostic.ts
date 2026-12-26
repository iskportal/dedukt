import type { SourceSpan } from './SourceSpan.ts';
import type { DiagnosticSeverity } from './DiagnosticSeverity.ts';
import type { DiagnosticCode } from './DiagnosticCode.ts';

export interface Diagnostic {
  readonly code: DiagnosticCode;
  readonly severity: DiagnosticSeverity;
  readonly message: string;
  readonly span: SourceSpan;
}
