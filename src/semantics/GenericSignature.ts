import type { EffectExpr } from './index.ts';
import type { Type } from './index.ts';
import type { GenericTypeParamSpec } from './GenericTypeParamSpec.ts';
import type { GenericCallParam } from './GenericCallParam.ts';

export interface GenericSignature {
  readonly name: string;
  readonly typeParams: readonly GenericTypeParamSpec[];
  readonly effectParams?: readonly string[];
  readonly params: readonly GenericCallParam[];
  readonly returnType: Type;
  readonly returnEffects?: EffectExpr;
}
