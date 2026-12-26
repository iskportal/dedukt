import type { UniverseLevel } from './UniverseLevel.ts';

export interface LMax {
  readonly kind: 'LMax';
  readonly left: UniverseLevel;
  readonly right: UniverseLevel;
}
