import type { Expr } from '../ast/index.ts';

// ============================================================================
// Memoization Cache ([ELAB-ALT-001]: keyed on (nodeId, envHash, expectedTypeHash))
// ============================================================================

export class ElaborationCache {
  private readonly nodeIds = new WeakMap<object, number>();
  private nextNodeId = 1;
  private readonly entries = new Map<string, Expr>();
  hits = 0;
  misses = 0;

  getNodeId(node: object): number {
    let id = this.nodeIds.get(node);
    if (id === undefined) {
      id = this.nextNodeId++;
      this.nodeIds.set(node, id);
    }
    return id;
  }

  makeKey(node: object, envHash: string, expectedTypeHash: string): string {
    return `${this.getNodeId(node)}|${envHash}|${expectedTypeHash}`;
  }

  get(node: object, envHash: string, expectedTypeHash: string): Expr | undefined {
    const key = this.makeKey(node, envHash, expectedTypeHash);
    const val = this.entries.get(key);
    if (val !== undefined) {
      this.hits++;
      return val;
    }
    this.misses++;
    return undefined;
  }

  set(node: object, envHash: string, expectedTypeHash: string, expr: Expr): void {
    const key = this.makeKey(node, envHash, expectedTypeHash);
    this.entries.set(key, expr);
  }

  get size(): number {
    return this.entries.size;
  }
}
