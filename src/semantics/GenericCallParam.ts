import type { EffectExpr } from './index.ts';
import type { Type } from './index.ts';

export interface GenericCallParam {
  readonly name: string | null;
  readonly type: Type;
  /** Optional effect expression if this parameter is a higher-order function with an effect var. */
  readonly effectExpr?: EffectExpr;
  /** Parameter names on which this parameter's type depends (for dependent postponement). */
  readonly dependsOnParams?: readonly string[];
}
