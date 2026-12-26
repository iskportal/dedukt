import type { KLevelZero } from './KLevelZero.ts';
import type { KLevelVar } from './KLevelVar.ts';
import type { KLevelSucc } from './KLevelSucc.ts';
import type { KLevelMax } from './KLevelMax.ts';

export type KLevel = KLevelZero | KLevelVar | KLevelSucc | KLevelMax;
