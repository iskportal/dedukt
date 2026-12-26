import type { Variance } from '../ast/index.ts';
import type { Type } from './index.ts';

// ============================================================================
// Generic Signature & Argument Descriptors
// ============================================================================

export interface GenericTypeParamSpec {
  readonly name: string;
  readonly variance?: Variance;
  readonly upperBounds?: readonly Type[];
  readonly lowerBounds?: readonly Type[];
}
