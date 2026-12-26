import type { SourceSpan } from '../diagnostics/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { LZero } from './LZero.ts';
import type { LVar } from './LVar.ts';
import type { LMax } from './LMax.ts';
import type { UniverseLevel } from './UniverseLevel.ts';
import type { UniverseConstraint } from './UniverseConstraint.ts';
import type { AtomicTerm } from './AtomicTerm.ts';
import type { AtomicEdge } from './AtomicEdge.ts';
import type { RightMaxConstraint } from './RightMaxConstraint.ts';
import type { UniverseSolution } from './UniverseSolution.ts';

export const L_ZERO: LZero = { kind: 'LZero' };

export const lVar = (name: string): LVar => ({ kind: 'LVar', name });

export const lSucc = (of: UniverseLevel, k = 1): UniverseLevel => {
  let cur = of;
  for (let i = 0; i < k; i++) cur = { kind: 'LSucc', of: cur };
  return cur;
};

export const lMax = (left: UniverseLevel, right: UniverseLevel): LMax => ({
  kind: 'LMax',
  left,
  right,
});

/** O13.2 helper for `<u : Level, u <= v>` and `<u : Level, u < v>`. */
export function makeUniverseConstraint(
  lhs: UniverseLevel,
  op: '<=' | '<',
  rhs: UniverseLevel,
  span: SourceSpan,
): UniverseConstraint {
  return { lhs, rhs, strict: op === '<', span };
}

// ============================================================================
// Normalized Atomic & Right-Max Forms
// ============================================================================

const ZERO_NODE = '__ZERO__';

function flattenLevelToMaxTerms(level: UniverseLevel, extraOffset = 0): AtomicTerm[] {
  switch (level.kind) {
    case 'LZero':
      return [{ base: ZERO_NODE, offset: extraOffset }];
    case 'LVar':
      return [{ base: level.name, offset: extraOffset }];
    case 'LSucc':
      return flattenLevelToMaxTerms(level.of, extraOffset + 1);
    case 'LMax':
      return [
        ...flattenLevelToMaxTerms(level.left, extraOffset),
        ...flattenLevelToMaxTerms(level.right, extraOffset),
      ];
  }
}

// ============================================================================
// Universe Constraint Solver ([UNIV-INF-003..004])
// ============================================================================

export function solveUniverses(
  constraints: readonly UniverseConstraint[],
  options: {
    readonly signatureVars?: readonly string[];
    readonly allVars?: readonly string[];
  } = {},
): UniverseSolution {
  const nodes = new Set<string>([ZERO_NODE]);
  for (const v of options.signatureVars ?? []) nodes.add(v);
  for (const v of options.allVars ?? []) nodes.add(v);

  const edges: AtomicEdge[] = [];
  const rightMaxList: RightMaxConstraint[] = [];

  // 1. Normalize constraints: split `max` on the left; collect right-side `max` separately.
  for (const c of constraints) {
    const lhsTerms = flattenLevelToMaxTerms(c.lhs, c.strict ? 1 : 0);
    const rhsTerms = flattenLevelToMaxTerms(c.rhs, 0);
    for (const t of lhsTerms) nodes.add(t.base);
    for (const t of rhsTerms) nodes.add(t.base);

    if (rhsTerms.length === 1) {
      const rhs = rhsTerms[0];
      for (const lhs of lhsTerms) {
        // lhs.base + lhs.offset <= rhs.base + rhs.offset
        // <=> lhs.base + (lhs.offset - rhs.offset) <= rhs.base
        const weight = lhs.offset - rhs.offset;
        if (lhs.base === rhs.base && weight > 0) {
          throw new DeduktDiagnosticError(
            'E4070',
            c.span,
            `inconsistent universe constraint: positive self-cycle (${lhs.base} + ${weight} <= ${rhs.base})`,
          );
        }
        edges.push({ from: lhs.base, to: rhs.base, weight, span: c.span });
      }
    } else {
      for (const lhs of lhsTerms) {
        rightMaxList.push({ lhs, rhsBranches: rhsTerms, span: c.span });
      }
    }
  }

  // Every universe variable satisfies `0 <= u` implicitly.
  const dummySpan: SourceSpan = constraints[0]?.span ?? {
    line: 1,
    col: 1,
    endLine: 1,
    endCol: 1,
  };
  for (const n of nodes) {
    if (n !== ZERO_NODE) {
      edges.push({ from: ZERO_NODE, to: n, weight: 0, span: dummySpan });
    }
  }

  // 2. All-pairs longest path (Floyd-Warshall on small universe graph) to detect
  //    positive-weight cycles (E4070), zero-weight cycles (u = v), and entailment!
  const nodeList = [...nodes];
  const idxOf = new Map<string, number>();
  nodeList.forEach((n, i) => idxOf.set(n, i));
  const N = nodeList.length;

  const NEG_INF = Number.NEGATIVE_INFINITY;
  const dist: number[][] = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => (i === j ? 0 : NEG_INF)),
  );

  for (const e of edges) {
    const u = idxOf.get(e.from)!;
    const v = idxOf.get(e.to)!;
    if (e.weight > dist[u][v]) {
      dist[u][v] = e.weight;
    }
  }

  for (let k = 0; k < N; k++) {
    for (let i = 0; i < N; i++) {
      if (dist[i][k] === NEG_INF) continue;
      for (let j = 0; j < N; j++) {
        if (dist[k][j] === NEG_INF) continue;
        const cand = dist[i][k] + dist[k][j];
        if (cand > dist[i][j]) {
          dist[i][j] = cand;
        }
      }
    }
  }

  // 3. Positive-weight cycle detection: dist[i][i] > 0 -> E4070!
  for (let i = 0; i < N; i++) {
    if (dist[i][i] > 0) {
      const culprit = edges.find((e) => e.from === nodeList[i] || e.to === nodeList[i]);
      throw new DeduktDiagnosticError(
        'E4070',
        culprit?.span ?? dummySpan,
        `inconsistent universe constraints: positive-weight cycle involving '${nodeList[i]}'`,
      );
    }
  }

  // 4. Zero-weight cycles: i and j are mutually reachable with dist[i][j] === 0 && dist[j][i] === 0 -> equated!
  const visited = new Set<number>();
  const equatedClasses: string[][] = [];
  const representative = new Map<string, string>();
  const zeroIdx = idxOf.get(ZERO_NODE)!;

  for (let i = 0; i < N; i++) {
    if (visited.has(i)) continue;
    const cls: string[] = [];
    for (let j = 0; j < N; j++) {
      if (dist[i][j] === 0 && dist[j][i] === 0) {
        visited.add(j);
        if (j !== zeroIdx) cls.push(nodeList[j]);
      }
    }
    if (cls.length > 0) {
      cls.sort();
      const rep = cls[0];
      for (const v of cls) representative.set(v, rep);
      if (cls.length > 1) {
        equatedClasses.push(cls);
      }
    }
  }

  // Least solution: dist[ZERO_NODE][v]
  const values = new Map<string, number>();
  for (let i = 0; i < N; i++) {
    if (i === zeroIdx) continue;
    values.set(nodeList[i], Math.max(0, dist[zeroIdx][i]));
  }

  // 5. Right-side `max` entailment check ([UNIV-INF-003]):
  //    `a + k <= max(b1 + m1, b2 + m2, ...)` is entailed iff for SOME branch j,
  //    `a + (k - m_j) <= b_j` is already entailed in the solved graph!
  for (const rm of rightMaxList) {
    const uIdx = idxOf.get(rm.lhs.base)!;
    const entailed = rm.rhsBranches.some((br) => {
      const vIdx = idxOf.get(br.base)!;
      const needed = rm.lhs.offset - br.offset;
      // Direct transitive entailment: dist[u][v] >= needed
      if (dist[uIdx][vIdx] >= needed) return true;
      // If lhs is constant `0 + k`, entailed if minVal(br) >= needed
      if (uIdx === zeroIdx && dist[zeroIdx][vIdx] >= needed) return true;
      return false;
    });
    if (!entailed) {
      throw new DeduktDiagnosticError(
        'E4071',
        rm.span,
        `unentailed universe max constraint: elaborator cannot choose a disjunct`,
      );
    }
  }

  // 6. Generalization ([UNIV-INF-004]):
  //    Signature variables become universe parameters with simplified constraints.
  const sigSet = new Set(options.signatureVars ?? []);
  const generalizedParams = [...sigSet].sort();
  const generalizedConstraints: { from: string; to: string; weight: number }[] = [];
  for (const a of generalizedParams) {
    const ai = idxOf.get(a)!;
    for (const b of generalizedParams) {
      if (a === b) continue;
      const bi = idxOf.get(b)!;
      if (dist[ai][bi] > NEG_INF && dist[ai][bi] >= 0) {
        generalizedConstraints.push({ from: a, to: b, weight: dist[ai][bi] });
      }
    }
  }

  return {
    values,
    equatedClasses,
    representative,
    generalizedParams,
    generalizedConstraints,
  };
}
