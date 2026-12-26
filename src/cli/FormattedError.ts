import type { SourceSpan } from '../diagnostics/index.ts';

export interface FormattedError {
  code: string;
  message: string;
  span?: SourceSpan;
}
