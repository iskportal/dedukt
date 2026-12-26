import type { SourceSpan } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { PrecedenceNode } from './PrecedenceNode.ts';
import type { OperatorNotationEntry } from './OperatorNotationEntry.ts';
import type { PrecedenceOrder } from './PrecedenceOrder.ts';
import { SYNTHETIC_SPAN } from './notation_pool.ts';

// ============================================================================
// Precedence Partial-Order DAG ([NOT-PREC-001..002], E5001, E5002, E5006)
// ============================================================================

export class PrecedenceDag {
  private readonly nodes = new Map<string, PrecedenceNode>();
  /** Directed edge `a -> b` means `a` binds strictly tighter than `b`. */
  private readonly tighterAdj = new Map<string, Set<string>>();
  /** Transitive closure: `a` reaches `b` iff `a` binds strictly tighter than `b`. */
  private readonly reachCache = new Map<string, Set<string>>();

  constructor(initialNodes: Iterable<PrecedenceNode> = [], errorSpan?: SourceSpan) {
    for (const node of initialNodes) {
      this.addNodeInternal(node);
    }
    this.validateAcyclic(errorSpan);
  }

  private addNodeInternal(node: PrecedenceNode): void {
    const existing = this.nodes.get(node.id);
    if (!existing) {
      this.nodes.set(node.id, node);
    }
    if (!this.tighterAdj.has(node.id)) {
      this.tighterAdj.set(node.id, new Set());
    }
    // `node.higher`: this binds tighter than each entry -> edge node.id -> h
    for (const h of node.higher) {
      this.tighterAdj.get(node.id)!.add(h);
      if (!this.tighterAdj.has(h)) this.tighterAdj.set(h, new Set());
    }
    // `node.lower`: this binds looser than each entry -> edge l -> node.id
    for (const l of node.lower) {
      if (!this.tighterAdj.has(l)) this.tighterAdj.set(l, new Set());
      this.tighterAdj.get(l)!.add(node.id);
    }
    this.reachCache.clear();
  }

  getNode(id: string): PrecedenceNode | undefined {
    return this.nodes.get(id);
  }

  hasNode(id: string): boolean {
    return this.nodes.has(id);
  }

  allNodes(): PrecedenceNode[] {
    return [...this.nodes.values()];
  }

  /**
   * [NOT-PREC-001]: Validate that the transitive closure of `higher` and `lower`
   * edges contains no cycle (`p ->+ p`). Throws `E5001` on any cycle.
   */
  validateAcyclic(errorSpan?: SourceSpan): void {
    // 0 = unvisited, 1 = visiting (on stack), 2 = visited
    const state = new Map<string, 0 | 1 | 2>();
    const dfs = (u: string, stack: string[]): void => {
      state.set(u, 1);
      stack.push(u);
      for (const v of this.tighterAdj.get(u) ?? []) {
        const st = state.get(v) ?? 0;
        if (st === 1) {
          const cycleStart = stack.indexOf(v);
          const cycle = [...stack.slice(cycleStart), v].join(' > ');
          const span =
            errorSpan ??
            this.nodes.get(v)?.span ??
            this.nodes.get(u)?.span ??
            SYNTHETIC_SPAN;
          throw new DeduktDiagnosticError(
            'E5001',
            span,
            `precedence cycle detected: ${cycle}`,
          );
        }
        if (st === 0) {
          dfs(v, stack);
        }
      }
      stack.pop();
      state.set(u, 2);
    };

    for (const id of this.tighterAdj.keys()) {
      if ((state.get(id) ?? 0) === 0) {
        dfs(id, []);
      }
    }
  }

  private reachableFrom(start: string): Set<string> {
    const cached = this.reachCache.get(start);
    if (cached) return cached;
    const visited = new Set<string>();
    const queue: string[] = [...(this.tighterAdj.get(start) ?? [])];
    while (queue.length > 0) {
      const cur = queue.pop()!;
      if (visited.has(cur)) continue;
      visited.add(cur);
      for (const nxt of this.tighterAdj.get(cur) ?? []) {
        if (!visited.has(nxt)) queue.push(nxt);
      }
    }
    this.reachCache.set(start, visited);
    return visited;
  }

  /**
   * Compare two precedence IDs in the strict partial order `(P, <)`.
   * Returns `'tighter'` if `a` binds strictly tighter than `b`, `'looser'` if
   * `a` binds strictly looser than `b`, `'equal'` if `a === b`, or `'incomparable'`.
   */
  compare(a: string, b: string): PrecedenceOrder {
    if (a === b) return 'equal';
    if (this.reachableFrom(a).has(b)) return 'tighter';
    if (this.reachableFrom(b).has(a)) return 'looser';
    return 'incomparable';
  }

  /** All precedences strictly looser than `id` (i.e. `id` binds tighter than them). */
  tighterThan(id: string): string[] {
    const reach = this.reachableFrom(id);
    return [...reach]
      .filter((p) => this.nodes.has(p))
      .map((p) => this.nodes.get(p)!.name)
      .sort();
  }

  /** All precedences strictly tighter than `id` (i.e. `id` binds looser than them). */
  looserThan(id: string): string[] {
    const result: string[] = [];
    for (const [otherId, node] of this.nodes.entries()) {
      if (otherId !== id && this.reachableFrom(otherId).has(id)) {
        result.push(node.name);
      }
    }
    return result.sort();
  }

  /**
   * [NOT-PREC-002] & Ch. 21 Step 3: Validate whether two infix operators may
   * appear unparenthesized in the same chain.
   * - Incomparable precedences -> `E5002`
   * - Same precedence with any `InfixNonAssoc` -> `E5006`
   * - Same precedence mixing `InfixLeft` and `InfixRight` -> `E5002`
   */
  checkOperatorPair(
    left: Pick<OperatorNotationEntry, 'symbol' | 'fixity' | 'precedenceId'>,
    right: Pick<OperatorNotationEntry, 'symbol' | 'fixity' | 'precedenceId'>,
    span: SourceSpan,
  ): PrecedenceOrder {
    const order = this.compare(left.precedenceId, right.precedenceId);
    if (order === 'incomparable') {
      throw new DeduktDiagnosticError(
        'E5002',
        span,
        `operators '${left.symbol}' (${left.precedenceId}) and '${right.symbol}' (${right.precedenceId}) have incomparable precedences; add explicit parentheses`,
      );
    }
    if (order === 'equal') {
      if (left.fixity === 'InfixNonAssoc' || right.fixity === 'InfixNonAssoc') {
        throw new DeduktDiagnosticError(
          'E5006',
          span,
          `cannot chain non-associative operator '${left.symbol}' with '${right.symbol}' at the same precedence`,
        );
      }
      if (left.fixity !== right.fixity) {
        throw new DeduktDiagnosticError(
          'E5002',
          span,
          `cannot mix ${left.fixity} '${left.symbol}' with ${right.fixity} '${right.symbol}' at the same precedence`,
        );
      }
    }
    return order;
  }
}
