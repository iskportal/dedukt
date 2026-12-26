import type { SourceSpan } from '../diagnostics/index.ts';
import type { Pattern } from './Pattern.ts';

export interface DestructPat {
  readonly kind: 'DestructPat';
  readonly ctor: string[];
  readonly subpats: Pattern[];
  readonly span: SourceSpan;
}
