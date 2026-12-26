import type { SourceSpan } from '../diagnostics/index.ts';
import type { ScriptAttachment } from './ScriptAttachment.ts';

/** Pass-1 operator token (`SYMBOL`, reserved op, or `MACRO_SYM`) with optional scripts. */
export interface OperatorTokenNode {
  readonly kind: 'OperatorToken';
  readonly text: string;
  readonly isMacroSym: boolean;
  readonly attachments: ScriptAttachment[];
  readonly span: SourceSpan;
}
