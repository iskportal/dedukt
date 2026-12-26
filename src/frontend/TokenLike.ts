// ============================================================================
// Span Extraction (1-indexed line & Unicode scalar column per [LEX-ENC-006])
// ============================================================================

export interface TokenLike {
  readonly line: number;
  readonly column: number;
  readonly text?: string | null;
}
