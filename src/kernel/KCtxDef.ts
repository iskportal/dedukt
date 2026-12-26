import type { KTerm } from './KTerm.ts';

export interface KCtxDef {
  readonly kind: 'Def';
  readonly name?: string;
  readonly type: KTerm;
  readonly value: KTerm;
}
