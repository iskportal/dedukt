import type { UnifyStepKind } from './UnifyStepKind.ts';

export interface UnifyStep {
  readonly kind: UnifyStepKind;
  readonly detail: string;
}
