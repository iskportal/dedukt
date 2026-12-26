import type { KLevel } from './KLevel.ts';

export interface KLevelSucc {
  readonly kind: 'KLevelSucc';
  readonly of: KLevel;
}
