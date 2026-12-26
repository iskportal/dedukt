import type { SourceSpan } from '../diagnostics/index.ts';
import type { CallArg } from './CallArg.ts';

export interface Annotation {
  readonly kind: 'Annotation';
  readonly name: string;
  readonly args: CallArg[];
  readonly span: SourceSpan;
}
