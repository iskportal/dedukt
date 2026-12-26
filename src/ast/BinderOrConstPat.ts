import type { SourceSpan } from '../diagnostics/index.ts';

export interface BinderOrConstPat {
  readonly kind: 'BinderOrConstPat';
  readonly name: string;
  readonly span: SourceSpan;
}
