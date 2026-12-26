import type { PrimType } from './PrimType.ts';
import type { TupleType } from './TupleType.ts';
import type { ListType } from './ListType.ts';
import type { FuncType } from './FuncType.ts';
import type { ContextRecordType } from './ContextRecordType.ts';
import type { SealedSumType } from './SealedSumType.ts';
import type { TypeVarType } from './TypeVarType.ts';
import type { AppType } from './AppType.ts';
import type { ExprType } from './ExprType.ts';

export type Type =
  | PrimType
  | TupleType
  | ListType
  | FuncType
  | ContextRecordType
  | SealedSumType
  | TypeVarType
  | AppType
  | ExprType;
