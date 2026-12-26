import type { Type } from './Type.ts';

export interface FuncParamType {
  readonly name: string | null;
  readonly type: Type;
}
