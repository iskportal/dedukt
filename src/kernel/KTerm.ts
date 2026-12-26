import type { KVar } from './KVar.ts';
import type { KSortTerm } from './KSortTerm.ts';
import type { KPi } from './KPi.ts';
import type { KLam } from './KLam.ts';
import type { KApp } from './KApp.ts';
import type { KLet } from './KLet.ts';
import type { KSigma } from './KSigma.ts';
import type { KPair } from './KPair.ts';
import type { KFst } from './KFst.ts';
import type { KSnd } from './KSnd.ts';
import type { KUnit } from './KUnit.ts';
import type { KStar } from './KStar.ts';
import type { KConst } from './KConst.ts';
import type { KInd } from './KInd.ts';
import type { KCon } from './KCon.ts';
import type { KElim } from './KElim.ts';
import type { KExprType } from './KExprType.ts';
import type { KQuote } from './KQuote.ts';
import type { KSplice } from './KSplice.ts';

export type KTerm =
  | KVar
  | KSortTerm
  | KPi
  | KLam
  | KApp
  | KLet
  | KSigma
  | KPair
  | KFst
  | KSnd
  | KUnit
  | KStar
  | KConst
  | KInd
  | KCon
  | KElim
  | KExprType
  | KQuote
  | KSplice;
