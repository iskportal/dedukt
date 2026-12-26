import type { LZero } from './LZero.ts';
import type { LVar } from './LVar.ts';
import type { LSucc } from './LSucc.ts';
import type { LMax } from './LMax.ts';

export type UniverseLevel = LZero | LVar | LSucc | LMax;
