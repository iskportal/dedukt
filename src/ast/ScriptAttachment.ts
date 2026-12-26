import type { SourceSpan } from '../diagnostics/index.ts';
import type { CallArg } from './CallArg.ts';

/** Script attachment carried on an operator token (e.g. `∂_{x}`, `\nabla^{2}`). */
export interface ScriptAttachment {
  readonly kind: 'ScriptAttachment';
  readonly script: 'Subscript' | 'Superscript';
  readonly args: CallArg[];
  readonly span: SourceSpan;
}
