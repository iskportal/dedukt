import type { KIndBlockDecl } from './KIndBlockDecl.ts';
import type { KCompiledMemberCon } from './KCompiledMemberCon.ts';
import type { KClosureMember } from './KClosureMember.ts';

/**
 * Verified inductive block stored in `KernelEnv` (`Σ_g`).
 */
export interface KCompiledIndBlock {
  readonly decl: KIndBlockDecl;
  /** Strictly-positive parameter flags `PosParams` for each parameter in `Δ_P` ([KERN-POS-001]). */
  readonly positiveParams: readonly boolean[];
  /** Closed `N(I)` member list ([KERN-NEST-001]). */
  readonly members: readonly KClosureMember[];
  /** All constructors across all members `J ∈ N(I)` in deterministic method order. */
  readonly memberConstructors: readonly KCompiledMemberCon[];
  /** True iff this block is a single non-nested subsingleton `Prop` family ([KERN-ELIM-002]). */
  readonly isSubsingletonProp: boolean;
  /** True iff any member `J ∈ N(I)` resides in `Prop` ([KERN-NEST-002]). */
  readonly hasPropMember: boolean;
}
