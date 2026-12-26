import type { BlockExpr, CallArg, CallExpr, CatchClause, Expr, MemberAccess, Stmt, WhenBranch } from '../ast/index.ts';
import type { Mutex, TaskScope } from '../concurrency/index.ts';
import type { Completion } from './Completion.ts';
import type { Value } from './Value.ts';
import type { Env } from './Env.ts';

// ============================================================================
// Continuation Stack Frames (K)
// ============================================================================

export type Frame =
  | { readonly kind: 'Scope'; readonly savedEnv: Env }
  | { readonly kind: 'Fn'; readonly savedEnv: Env }
  | { readonly kind: 'BlockSeq'; readonly stmts: readonly Stmt[]; readonly idx: number; readonly result: Expr }
  | { readonly kind: 'ModuleScript'; readonly stmts: readonly Stmt[]; readonly idx: number }
  | { readonly kind: 'Bind'; readonly symKey: string | null; readonly isMut: boolean }
  | { readonly kind: 'Assign'; readonly symKey: string | null }
  | { readonly kind: 'WhileCond'; readonly cond: Expr; readonly body: BlockExpr }
  | { readonly kind: 'WhileBody'; readonly cond: Expr; readonly body: BlockExpr }
  | { readonly kind: 'MultiBind'; readonly symKeys: readonly (string | null)[]; readonly isMut: boolean }
  | { readonly kind: 'ExprStmt' }
  | { readonly kind: 'Return' }
  | { readonly kind: 'Throw' }
  | { readonly kind: 'Try'; readonly catches: readonly CatchClause[]; readonly finallyBlock: BlockExpr | null; readonly savedEnv: Env }
  | { readonly kind: 'Fin'; readonly finallyBlock: BlockExpr; readonly savedEnv: Env }
  | { readonly kind: 'Then'; readonly pending: Completion }
  | { readonly kind: 'TaskScope'; readonly scope: TaskScope }
  | { readonly kind: 'TaskScopeDrain'; readonly scope: TaskScope; readonly bodyCompletion: Completion }
  | { readonly kind: 'Unlock'; readonly mutex: Mutex<Value> }
  | { readonly kind: 'If'; readonly thenBranch: Expr; readonly elseBranch: Expr }
  | { readonly kind: 'WhenScrut'; readonly branches: readonly WhenBranch[] }
  | {
      readonly kind: 'WhenGuard';
      readonly branch: WhenBranch;
      readonly restBranches: readonly WhenBranch[];
      readonly scrutVal: Value | null;
      readonly outerEnv: Env;
    }
  | { readonly kind: 'TupleElems'; readonly elements: readonly Expr[]; readonly idx: number; readonly acc: Value[] }
  | { readonly kind: 'CallCallee'; readonly args: readonly CallArg[]; readonly call: CallExpr }
  | {
      readonly kind: 'CallArgs';
      readonly calleeVal: Value;
      readonly args: readonly CallArg[];
      readonly idx: number;
      readonly evaluated: Value[];
      readonly call: CallExpr;
    }
  | { readonly kind: 'Member'; readonly member: string; readonly memExpr: MemberAccess }
  | { readonly kind: 'IndexRecv'; readonly indices: readonly Expr[] }
  | { readonly kind: 'IndexArgs'; readonly recvVal: Value; readonly indices: readonly Expr[]; readonly idx: number; readonly acc: Value[] };
