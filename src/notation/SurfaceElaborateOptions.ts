import type { SurfaceTypeOracle } from './SurfaceTypeOracle.ts';
import { SurfaceElaborationMemo } from './SurfaceElaborationMemo.ts';

export interface SurfaceElaborateOptions {
  readonly typeOracle?: SurfaceTypeOracle;
  readonly expectedType?: string | null;
  readonly memo?: SurfaceElaborationMemo;
  /** Live derivation cap per `[ELAB-TERM-002]` (default 1024; overflow -> E5009). */
  readonly maxDerivations?: number;
}
