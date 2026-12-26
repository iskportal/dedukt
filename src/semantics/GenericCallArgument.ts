import type { Effect } from '../ast/index.ts';
import type { SourceSpan } from '../diagnostics/index.ts';
import type { Type } from './index.ts';

export interface GenericCallArgument {
  /** Synthesized type of the argument, or null if postponed (e.g., unannotated lambda or `{,}`). */
  readonly synthesizedType: Type | null;
  /** Synthesized effect set when the argument is a function value. */
  readonly synthesizedEffects?: ReadonlySet<Effect>;
  /** Checker callback invoked in Step 4 for postponed arguments once θ is solved. */
  readonly checkPostponed?: (expectedType: Type) => void;
  readonly span: SourceSpan;
}
