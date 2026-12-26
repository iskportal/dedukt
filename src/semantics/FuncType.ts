import type { Effect } from '../ast/index.ts';
import type { FuncParamType } from './FuncParamType.ts';
import type { Type } from './Type.ts';

export interface FuncType {
  readonly kind: 'Func';
  readonly params: readonly FuncParamType[];
  readonly ret: Type;
  readonly effects: ReadonlySet<Effect>;
}
