import type { SourceSpan } from '../diagnostics/index.ts';
import type { TypeExpr } from './TypeExpr.ts';
import type { OperatorTokenNode } from './OperatorTokenNode.ts';

export type SurfaceChainSeparator =
  | {
      readonly kind: 'OpSep';
      readonly operators: OperatorTokenNode[];
      readonly span: SourceSpan;
    }
  | {
      readonly kind: 'IsSep';
      readonly targetType: TypeExpr;
      readonly span: SourceSpan;
    }
  | {
      readonly kind: 'InSep';
      readonly span: SourceSpan;
    };
