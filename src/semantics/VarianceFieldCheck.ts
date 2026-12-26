import type { SourceSpan } from '../diagnostics/index.ts';
import type { Type } from './index.ts';

export interface VarianceFieldCheck {
  readonly name: string;
  readonly type: Type;
  readonly isMut: boolean;
  readonly span: SourceSpan;
}
