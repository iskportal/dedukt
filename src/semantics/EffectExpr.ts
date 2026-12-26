import type { Effect } from '../ast/index.ts';

// ============================================================================
// Effect Expressions & `effect T` Polymorphism (O7, [GEN-INST-002a])
// ============================================================================

export type EffectExpr =
  | { readonly kind: 'ConcreteEffect'; readonly effects: ReadonlySet<Effect> }
  | { readonly kind: 'EffectVar'; readonly name: string }
  | { readonly kind: 'EffectUnion'; readonly parts: readonly EffectExpr[] };
