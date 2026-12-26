import type { AssignStmt } from './AssignStmt.ts';
import type { WhileStmt } from './WhileStmt.ts';
import type { ValBind } from './ValBind.ts';
import type { MutBind } from './MutBind.ts';
import type { MultiBind } from './MultiBind.ts';
import type { ReturnExpr } from './ReturnExpr.ts';
import type { ThrowExpr } from './ThrowExpr.ts';
import type { ExprStmt } from './ExprStmt.ts';
import type { DeclStmt } from './DeclStmt.ts';

export type Stmt =
  | ValBind
  | MutBind
  | MultiBind
  | ReturnExpr
  | ThrowExpr
  | ExprStmt
  | DeclStmt
  | AssignStmt
  | WhileStmt;
