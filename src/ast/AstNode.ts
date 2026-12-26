import type { Annotation } from './Annotation.ts';
import type { Constraint } from './Constraint.ts';
import type { GenericParam } from './GenericParam.ts';
import type { Param } from './Param.ts';
import type { TypeArg } from './TypeArg.ts';
import type { TypeExpr } from './TypeExpr.ts';
import type { Pattern } from './Pattern.ts';
import type { WhenBranch } from './WhenBranch.ts';
import type { CallArg } from './CallArg.ts';
import type { ScriptAttachment } from './ScriptAttachment.ts';
import type { OperatorTokenNode } from './OperatorTokenNode.ts';
import type { SurfaceChainSegment } from './SurfaceChainSegment.ts';
import type { Expr } from './Expr.ts';
import type { Stmt } from './Stmt.ts';
import type { SealedVariantRef } from './SealedVariantRef.ts';
import type { NotationMetavar } from './NotationMetavar.ts';
import type { Decl } from './Decl.ts';
import type { ModuleNode } from './ModuleNode.ts';

export type AstNode =
  | ModuleNode
  | Decl
  | Stmt
  | Expr
  | TypeExpr
  | TypeArg
  | Pattern
  | WhenBranch
  | CallArg
  | Annotation
  | Constraint
  | GenericParam
  | Param
  | SealedVariantRef
  | NotationMetavar
  | OperatorTokenNode
  | ScriptAttachment
  | SurfaceChainSegment;
