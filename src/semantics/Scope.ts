import type { SourceSpan } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { SymbolId } from './SymbolId.ts';
import type { SymbolEntry } from './SymbolEntry.ts';
import type { ScopeKind } from './ScopeKind.ts';
import type { ImportRecord } from './ImportRecord.ts';
import { symbolKey, sameSymbol } from './symbols.ts';

export class Scope {
  readonly kind: ScopeKind;
  readonly parent: Scope | null;
  /** Owning Context symbol if `kind === 'context'`. */
  readonly ownerContextSym: SymbolId | null;
  readonly declared = new Map<string, SymbolEntry[]>();
  readonly imports = new Map<string, ImportRecord[]>();

  constructor(
    kind: ScopeKind,
    parent: Scope | null,
    ownerContextSym: SymbolId | null = null,
  ) {
    this.kind = kind;
    this.parent = parent;
    this.ownerContextSym = ownerContextSym;
  }

  /**
   * Declares `entry` in this scope, enforcing [DECL-SCOPE-001]:
   * redeclaring the exact same name with an identical parameter signature
   * (or redeclaring any non-overloadable symbol) in the same scope emits E3001.
   */
  define(entry: SymbolEntry): void {
    const existing = this.declared.get(entry.name);
    if (!existing) {
      this.declared.set(entry.name, [entry]);
      return;
    }

    for (const prev of existing) {
      const bothFunctions =
        prev.signatureKey !== null && entry.signatureKey !== null;
      if (!bothFunctions || prev.signatureKey === entry.signatureKey) {
        throw new DeduktDiagnosticError(
          'E3001',
          entry.span,
          `duplicate declaration of '${entry.name}' in the same scope`,
        );
      }
    }
    existing.push(entry);
  }

  /** Registers an imported symbol brought into scope via `using`. */
  addImport(entry: SymbolEntry, sourceKey: string): void {
    const list = this.imports.get(entry.name) ?? [];
    // Deduplicate identical (symbol, source) pairs
    if (
      !list.some(
        (r) => sameSymbol(r.entry.sym, entry.sym) && r.sourceKey === sourceKey,
      )
    ) {
      list.push({ entry, sourceKey });
      this.imports.set(entry.name, list);
    }
  }

  /**
   * Lexically resolves `name` from innermost to outermost scope.
   * Per [MOD-USE-003]: a declared name in a scope shadows an imported name;
   * an unqualified reference to a name imported from two distinct sources
   * (with distinct non-overloadable symbols) emits E3004.
   */
  lookup(name: string, span: SourceSpan): SymbolEntry[] | null {
    let cur: Scope | null = this;
    while (cur !== null) {
      const decls = cur.declared.get(name);
      if (decls && decls.length > 0) {
        return decls;
      }

      const imps = cur.imports.get(name);
      if (imps && imps.length > 0) {
        const uniqueBySym = new Map<string, SymbolEntry>();
        for (const rec of imps) {
          uniqueBySym.set(symbolKey(rec.entry.sym), rec.entry);
        }
        const entries = [...uniqueBySym.values()];
        if (entries.length > 1) {
          // Ambiguous unless every imported entry is an overloadable function
          // with distinct parameter signatures.
          const allDistinctFunctions =
            entries.every((e) => e.signatureKey !== null) &&
            new Set(entries.map((e) => e.signatureKey)).size === entries.length;
          if (!allDistinctFunctions) {
            throw new DeduktDiagnosticError(
              'E3004',
              span,
              `ambiguous unqualified reference to '${name}' imported from multiple sources`,
            );
          }
        }
        return entries;
      }

      cur = cur.parent;
    }
    return null;
  }

  /** Checks if currently inside a function body (for [EXPR-RET-001] E3010). */
  isInsideFunction(): boolean {
    let cur: Scope | null = this;
    while (cur !== null) {
      if (cur.kind === 'function') return true;
      if (cur.kind === 'context') return false;
      cur = cur.parent;
    }
    return false;
  }

  /** Checks if currently inside `contextSym` (allowing `local` member access). */
  isInsideContext(contextSym: SymbolId): boolean {
    let cur: Scope | null = this;
    while (cur !== null) {
      if (cur.ownerContextSym && sameSymbol(cur.ownerContextSym, contextSym)) {
        return true;
      }
      cur = cur.parent;
    }
    return false;
  }

  /**
   * Collects Tier 2 (lexical) and Tier 3 (imported) UFCS callable candidates
   * named `memberName` without performing type-based overload selection (M4).
   */
  collectExtensionCandidates(memberName: string): {
    tier2Lexical: SymbolEntry[];
    tier3Imported: SymbolEntry[];
  } {
    const tier2Lexical: SymbolEntry[] = [];
    const tier3Imported: SymbolEntry[] = [];
    const seenT2 = new Set<string>();
    const seenT3 = new Set<string>();

    let cur: Scope | null = this;
    while (cur !== null && cur.kind !== 'prelude') {
      const decls = cur.declared.get(memberName);
      if (decls) {
        for (const e of decls) {
          const k = symbolKey(e.sym);
          if (e.isCallable && !seenT2.has(k)) {
            seenT2.add(k);
            tier2Lexical.push(e);
          }
        }
      }
      const imps = cur.imports.get(memberName);
      if (imps) {
        for (const rec of imps) {
          const k = symbolKey(rec.entry.sym);
          if (rec.entry.isCallable && !seenT3.has(k)) {
            seenT3.add(k);
            tier3Imported.push(rec.entry);
          }
        }
      }
      cur = cur.parent;
    }

    return { tier2Lexical, tier3Imported };
  }
}
