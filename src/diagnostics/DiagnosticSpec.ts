import type { DiagnosticSeverity } from './DiagnosticSeverity.ts';
import type { DiagnosticPhase } from './DiagnosticPhase.ts';

export interface DiagnosticSpec {
  readonly severity: DiagnosticSeverity;
  readonly phase: DiagnosticPhase;
  readonly summary: string;
}
