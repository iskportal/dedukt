import type { UniverseLevel } from './UniverseLevel.ts';

export interface LSucc {
  readonly kind: 'LSucc';
  readonly of: UniverseLevel;
}
