import type { ElaboratedCandidate } from './ElaboratedCandidate.ts';

/**
 * Memoization table keyed on `(S, Γ, E)` per `[ELAB-ALT-001]` to prevent
 * exponential blowup on repeated sub-expressions and long operator chains.
 */
export class SurfaceElaborationMemo {
  private readonly cache = new Map<string, readonly ElaboratedCandidate[]>();
  hits = 0;
  misses = 0;

  makeKey(subjectKey: string, envHash: string, expectedType: string | null): string {
    return `${subjectKey}|${envHash}|${expectedType ?? '*'}`;
  }

  get(key: string): readonly ElaboratedCandidate[] | undefined {
    const found = this.cache.get(key);
    if (found !== undefined) {
      this.hits++;
    } else {
      this.misses++;
    }
    return found;
  }

  set(key: string, value: readonly ElaboratedCandidate[]): void {
    this.cache.set(key, value);
  }

  get size(): number {
    return this.cache.size;
  }
}
