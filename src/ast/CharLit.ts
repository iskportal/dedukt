import type { SourceSpan } from '../diagnostics/index.ts';

export interface CharLit {
  readonly kind: 'CharLit';
  readonly raw: string;
  /** Decoded Unicode scalar value (UInt32 in Ch. 34.2). */
  readonly scalar: number;
  readonly span: SourceSpan;
}
