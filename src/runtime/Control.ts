import type { Expr, Stmt } from '../ast/index.ts';
import type { Completion } from './Completion.ts';

// ============================================================================
// Small-Step Continuation-Stack Machine ⟨c | ρ | K⟩
// ============================================================================

export type Control =
  | { readonly tag: 'expr'; readonly node: Expr }
  | { readonly tag: 'stmt'; readonly node: Stmt }
  | { readonly tag: 'comp'; readonly comp: Completion };
