import type { SourceSpan } from '../diagnostics/index.ts';
import type { NotationInfo } from '../notation/index.ts';
import type { SymbolKind, Type } from '../semantics/index.ts';

/** Cursor hover / go-to-definition inspection result from `inspectAt(checkResult, line, col)`. */
export interface InspectInfo {
  readonly kind: 'symbol' | 'expression' | 'operator' | 'type' | 'declaration';
  readonly name: string | null;
  readonly type: Type | null;
  readonly formattedType: string | null;
  readonly span: SourceSpan;
  readonly definitionSpan: SourceSpan | null;
  readonly symbolKind: SymbolKind | null;
  readonly notations: readonly NotationInfo[];
}
