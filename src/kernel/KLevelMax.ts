import type { KLevel } from './KLevel.ts';

export interface KLevelMax {
  readonly kind: 'KLevelMax';
  readonly left: KLevel;
  readonly right: KLevel;
}
