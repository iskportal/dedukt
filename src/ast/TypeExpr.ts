import type { NamedType } from './NamedType.ts';
import type { UnitType } from './UnitType.ts';
import type { ProductType } from './ProductType.ts';
import type { SumType } from './SumType.ts';
import type { FunctionType } from './FunctionType.ts';

export type TypeExpr =
  | NamedType
  | UnitType
  | ProductType
  | SumType
  | FunctionType;
