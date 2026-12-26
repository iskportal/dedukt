import type { SourceSpan } from './SourceSpan.ts';
import type { DiagnosticCode } from './DiagnosticCode.ts';
import type { Diagnostic } from './Diagnostic.ts';
import { createDiagnostic, formatSpan } from './diagnostics.ts';

export class DeduktDiagnosticError extends Error {
  readonly diagnostic: Diagnostic;

  constructor(code: DiagnosticCode, span: SourceSpan, message?: string) {
    const diagnostic = createDiagnostic(code, span, message);
    super(`${diagnostic.code} at ${formatSpan(span)}: ${diagnostic.message}`);
    this.name = 'DeduktDiagnosticError';
    this.diagnostic = diagnostic;
  }
}
