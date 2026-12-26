import type { LiteralExpr } from './LiteralExpr.ts';
import type { Ident } from './Ident.ts';
import type { TupleExpr } from './TupleExpr.ts';
import type { BlockExpr } from './BlockExpr.ts';
import type { IfExpr } from './IfExpr.ts';
import type { WhenExpr } from './WhenExpr.ts';
import type { CallExpr } from './CallExpr.ts';
import type { LambdaExpr } from './LambdaExpr.ts';
import type { MemberAccess } from './MemberAccess.ts';
import type { IndexExpr } from './IndexExpr.ts';
import type { ReturnExpr } from './ReturnExpr.ts';
import type { ThrowExpr } from './ThrowExpr.ts';
import type { TryExpr } from './TryExpr.ts';
import type { CircumfixExpr } from './CircumfixExpr.ts';
import type { SubscriptExpr } from './SubscriptExpr.ts';
import type { SuperscriptExpr } from './SuperscriptExpr.ts';
import type { JuxtaChain } from './JuxtaChain.ts';
import type { InspectionExpr } from './InspectionExpr.ts';
import type { QuoteExpr } from './QuoteExpr.ts';
import type { SpliceExpr } from './SpliceExpr.ts';
import type { MacroSymExpr } from './MacroSymExpr.ts';
import type { SurfaceOpChain } from './SurfaceOpChain.ts';

export type Expr =
  | LiteralExpr
  | Ident
  | TupleExpr
  | BlockExpr
  | IfExpr
  | WhenExpr
  | CallExpr
  | LambdaExpr
  | MemberAccess
  | IndexExpr
  | ReturnExpr
  | ThrowExpr
  | TryExpr
  | CircumfixExpr
  | SubscriptExpr
  | SuperscriptExpr
  | JuxtaChain
  | InspectionExpr
  | QuoteExpr
  | SpliceExpr
  | MacroSymExpr
  | SurfaceOpChain;
