import type { KTerm } from './index.ts';
import type { UnifyStep } from './UnifyStep.ts';

export type IndexUnifyResult =
  | {
      readonly status: 'solved';
      /** Map from flexible de Bruijn variable index to its solved term. */
      readonly substitution: ReadonlyMap<number, KTerm>;
      readonly steps: readonly UnifyStep[];
    }
  | {
      readonly status: 'impossible';
      readonly reason: 'conflict' | 'cycle';
      readonly steps: readonly UnifyStep[];
    };
