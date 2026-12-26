import type { TypeRef } from './TypeRef.ts';
import type { NotationInfo } from './NotationInfo.ts';

/** [NOT-INSP-001]: Detailed entry returned by `op??` (`List<NotationDetail>`). */
export interface NotationDetail {
  readonly info: NotationInfo;
  /** Active precedences strictly looser than this entry's precedence. */
  readonly tighterThan: readonly string[];
  /** Active precedences strictly tighter than this entry's precedence. */
  readonly looserThan: readonly string[];
  readonly parameterTypes: readonly TypeRef[];
  readonly resultType: TypeRef;
  readonly constraints: readonly TypeRef[];
}
