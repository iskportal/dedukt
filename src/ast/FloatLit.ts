import type { SourceSpan } from '../diagnostics/index.ts';

export interface FloatLit {
  readonly kind: 'FloatLit';
  /** Original source token text. */
  readonly raw: string;
  /** IEEE-754 Float64 approximation. */
  readonly value: number;
  readonly suffix: string | null;
  /**
   * Cleaned exact decimal lexeme (underscores removed) when `suffix === null`,
   * preserved for [TYPE-LIT-002] exact Real/Rational checking; null if suffixed.
   */
  readonly exactDecimalLexeme: string | null;
  readonly span: SourceSpan;
}
