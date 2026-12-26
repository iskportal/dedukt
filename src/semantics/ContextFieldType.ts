import type { Type } from './Type.ts';

export interface ContextFieldType {
  readonly name: string;
  readonly type: Type;
  readonly isMut: boolean;
  readonly isAbstract: boolean;
  readonly isLocal: boolean;
}
