import type { WildPat } from './WildPat.ts';
import type { TypeTestPat } from './TypeTestPat.ts';
import type { RangePat } from './RangePat.ts';
import type { DestructPat } from './DestructPat.ts';
import type { LitPat } from './LitPat.ts';
import type { BinderOrConstPat } from './BinderOrConstPat.ts';
import type { ExprPat } from './ExprPat.ts';

export type Pattern =
  | WildPat
  | TypeTestPat
  | RangePat
  | DestructPat
  | LitPat
  | BinderOrConstPat
  | ExprPat;
