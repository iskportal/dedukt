import { OperatorTable } from './OperatorTable.ts';
import { ElaborationCache } from './ElaborationCache.ts';

// ============================================================================
// Public Entry Point
// ============================================================================

export interface ElaborateOptions {
  readonly file?: string;
  readonly operators?: OperatorTable;
  readonly cache?: ElaborationCache;
  readonly expectedTypeHash?: string;
  readonly allowSurface?: boolean;
}
