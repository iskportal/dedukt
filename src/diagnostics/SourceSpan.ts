/**
 * Normative diagnostic codes and error types grounded in
 * spec/dedukt-spec-v0.9-rev3.1.tex (Section "Normative Diagnostic Error Code Ranges"
 * and [SRC-WARN-001]).
 */

/** 1-indexed line and 1-indexed Unicode scalar column span ([LEX-ENC-006]). */
export interface SourceSpan {
  readonly line: number;
  readonly col: number;
  readonly endLine: number;
  readonly endCol: number;
  readonly file?: string;
}
