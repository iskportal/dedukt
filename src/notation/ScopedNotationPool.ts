import type { NotationDecl, SourceSpan } from '../ast/index.ts';
import type { SymbolId } from '../semantics/index.ts';
import type { PrecedenceNode } from './PrecedenceNode.ts';
import type { SymbolRef } from './SymbolRef.ts';
import type { TypeRef } from './TypeRef.ts';
import type { NotationInfo } from './NotationInfo.ts';
import type { NotationDetail } from './NotationDetail.ts';
import type { PatternNotationEntry } from './PatternNotationEntry.ts';
import type { NotationEntry } from './NotationEntry.ts';
import { PrecedenceDag } from './PrecedenceDag.ts';
import type { NotationScopeKind } from './NotationScopeKind.ts';
import { nextNotationEntryId, toNotationInfo, toNotationDetail, compareBySourcePosition, assertNotRebindingEquals, classifyPatternNotation, extractTargetName, formatTypeExpr } from './notation_pool.ts';

export class ScopedNotationPool {
  readonly scopeKind: NotationScopeKind;
  readonly origin: SymbolRef;
  readonly parent: ScopedNotationPool | null;

  private readonly declaredEntries: NotationEntry[] = [];
  private readonly importedEntries: NotationEntry[] = [];
  private readonly reexportedEntries: NotationEntry[] = [];

  private readonly declaredPrecedences: PrecedenceNode[] = [];
  private readonly importedPrecedences: PrecedenceNode[] = [];
  private readonly reexportedPrecedences: PrecedenceNode[] = [];

  private readonly importedEntryIds = new Set<string>();
  private readonly reexportedEntryIds = new Set<string>();
  private readonly importedPrecIds = new Set<string>();
  private readonly reexportedPrecIds = new Set<string>();

  constructor(
    scopeKind: NotationScopeKind,
    origin: SymbolRef,
    parent: ScopedNotationPool | null = null,
  ) {
    this.scopeKind = scopeKind;
    this.origin = origin;
    this.parent = parent;
  }

  /** Add a precedence node to this scope and validate acyclicity (`E5001`). */
  addPrecedence(node: PrecedenceNode): void {
    this.declaredPrecedences.push(node);
    this.buildPrecedenceDag(node.span);
  }

  /**
   * Add a notation entry to this scope.
   * Enforces `[NOT-EQ-001]` (`E5003`): user notations MUST NOT bind `=`.
   */
  addEntry(entry: NotationEntry): void {
    const isCore = entry.kind === 'OperatorNotation' && entry.isCore;
    if (!isCore) {
      assertNotRebindingEquals(entry);
    }
    this.declaredEntries.push(entry);
  }

  /**
   * Register a lowered `NotationDecl` into this scope as a `PatternNotationEntry`.
   * Enforces `[NOT-EQ-001]` (`E5003`) if the surface pattern binds `=`.
   */
  addNotationDecl(
    decl: NotationDecl,
    options: {
      readonly precedenceId?: string | null;
      readonly targetSym?: SymbolId;
      readonly resultType?: TypeRef;
    } = {},
  ): PatternNotationEntry {
    const { symbol, fixity } = classifyPatternNotation(decl.pattern);
    const targetName = extractTargetName(decl.target);
    const parameterTypes: TypeRef[] = decl.metavars.map((mv) => ({
      name:
        mv.typeConstraints.length > 0
          ? formatTypeExpr(mv.typeConstraints[0])
          : mv.category,
    }));
    const constraints: TypeRef[] = [];
    for (const mv of decl.metavars) {
      for (const prop of mv.propertyConstraints) {
        constraints.push({ name: `${mv.name} :: ${formatTypeExpr(prop)}` });
      }
    }

    const entry: PatternNotationEntry = {
      kind: 'PatternNotation',
      id: nextNotationEntryId('pat'),
      symbol,
      fixity,
      precedenceId: options.precedenceId ?? null,
      target: options.targetSym
        ? { name: targetName, sym: options.targetSym }
        : { name: targetName },
      origin: this.origin,
      isLocal: decl.isLocal,
      decl,
      parameterTypes,
      resultType: options.resultType ?? { name: 'Any' },
      constraints,
      span: decl.span,
    };

    this.addEntry(entry);
    return entry;
  }

  /**
   * `[PATL-ACT-001]` & `[MOD-USE-001..002]`: Import public notations and
   * precedences from `sourcePool` via `using` or `local using`.
   * - `local` entries in `sourcePool` are never imported.
   * - Public entries & re-exported entries in `sourcePool` are imported.
   * - If `!isLocalImport` and this is a `context` scope, imported items are
   *   also re-exported to downstream importers.
   * - Validates the combined precedence DAG for cycles (`E5001`).
   */
  importFrom(
    sourcePool: ScopedNotationPool,
    isLocalImport: boolean,
    span: SourceSpan,
  ): void {
    const exportablePrecs = sourcePool.getExportablePrecedences();
    for (const prec of exportablePrecs) {
      if (!this.importedPrecIds.has(prec.id)) {
        this.importedPrecIds.add(prec.id);
        this.importedPrecedences.push(prec);
      }
      if (!isLocalImport && this.scopeKind === 'context' && !this.reexportedPrecIds.has(prec.id)) {
        this.reexportedPrecIds.add(prec.id);
        this.reexportedPrecedences.push(prec);
      }
    }

    const exportableEntries = sourcePool.getExportableEntries();
    for (const entry of exportableEntries) {
      if (!this.importedEntryIds.has(entry.id)) {
        this.importedEntryIds.add(entry.id);
        this.importedEntries.push(entry);
      }
      if (!isLocalImport && this.scopeKind === 'context' && !this.reexportedEntryIds.has(entry.id)) {
        this.reexportedEntryIds.add(entry.id);
        this.reexportedEntries.push(entry);
      }
    }

    // Re-validate merged precedence DAG in this scope (`E5001`)
    this.buildPrecedenceDag(span);
  }

  getExportableEntries(): NotationEntry[] {
    const out: NotationEntry[] = [];
    const seen = new Set<string>();
    for (const e of this.declaredEntries) {
      if (e.isLocal || seen.has(e.id)) continue;
      seen.add(e.id);
      out.push(e);
    }
    for (const e of this.reexportedEntries) {
      if (e.isLocal || seen.has(e.id)) continue;
      seen.add(e.id);
      out.push(e);
    }
    return out;
  }

  getExportablePrecedences(): PrecedenceNode[] {
    const out: PrecedenceNode[] = [];
    const seen = new Set<string>();
    for (const p of this.declaredPrecedences) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
    }
    for (const p of this.reexportedPrecedences) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
    }
    return out;
  }

  /** Build the active `PrecedenceDag` for this scope (including all ancestors & imports). */
  buildPrecedenceDag(errorSpan?: SourceSpan): PrecedenceDag {
    const allPrecs: PrecedenceNode[] = [];
    const seen = new Set<string>();
    let cur: ScopedNotationPool | null = this;
    while (cur !== null) {
      for (const p of cur.declaredPrecedences) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          allPrecs.push(p);
        }
      }
      for (const p of cur.importedPrecedences) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          allPrecs.push(p);
        }
      }
      cur = cur.parent;
    }
    return new PrecedenceDag(allPrecs, errorSpan);
  }

  /**
   * Collect all active notation entries visible in this scope, ordered by
   * deterministic scope tier (innermost declared -> innermost imported ->
   * parent declared -> parent imported -> ... -> Core) and then by source
   * position within each tier (`[NOT-INSP-001]`).
   */
  getActiveEntries(symbol?: string): NotationEntry[] {
    const result: NotationEntry[] = [];
    const seen = new Set<string>();

    let cur: ScopedNotationPool | null = this;
    while (cur !== null) {
      const tierGroups = [cur.declaredEntries, cur.importedEntries];
      for (const group of tierGroups) {
        const matching = group.filter(
          (e) => !seen.has(e.id) && (symbol === undefined || e.symbol === symbol),
        );
        matching.sort(compareBySourcePosition);
        for (const e of matching) {
          seen.add(e.id);
          result.push(e);
        }
      }
      cur = cur.parent;
    }

    return result;
  }

  /**
   * `[NOT-INSP-001]`: Evaluate `op?` (`level === 'summary'`, returning
   * `List<NotationInfo>`) or `op??` (`level === 'detail'`, returning
   * `List<NotationDetail>`) in deterministic (scope tier, source position) order.
   */
  inspect(symbol: string, level: 'summary'): NotationInfo[];
  inspect(symbol: string, level: 'detail'): NotationDetail[];
  inspect(
    symbol: string,
    level: 'summary' | 'detail',
  ): NotationInfo[] | NotationDetail[];
  inspect(
    symbol: string,
    level: 'summary' | 'detail',
  ): NotationInfo[] | NotationDetail[] {
    const entries = this.getActiveEntries(symbol);
    if (level === 'summary') {
      return entries.map((e) => toNotationInfo(e));
    }
    const dag = this.buildPrecedenceDag();
    return entries.map((e) => toNotationDetail(e, dag));
  }
}
