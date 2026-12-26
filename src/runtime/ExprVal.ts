import type { Value } from './Value.ts';

export type ExprVal = Extract<Value, { kind: 'ExprVal' }>;
