import type { SymbolId } from './index.ts';
import type { ContextFieldType } from './ContextFieldType.ts';
import type { Type } from './Type.ts';

export interface ContextRecordType {
  readonly kind: 'Context';
  readonly sym: SymbolId;
  readonly name: string;
  readonly typeArgs: readonly Type[];
  readonly fields: readonly ContextFieldType[];
}
