import type { IntLit } from './IntLit.ts';
import type { FloatLit } from './FloatLit.ts';
import type { BoolLit } from './BoolLit.ts';
import type { CharLit } from './CharLit.ts';
import type { StringLit } from './StringLit.ts';
import type { UnitLit } from './UnitLit.ts';

export type LiteralExpr =
  | IntLit
  | FloatLit
  | BoolLit
  | CharLit
  | StringLit
  | UnitLit;
