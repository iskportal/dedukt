import type { SourceSpan } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { SymbolId } from './SymbolId.ts';
import type { InjectionId } from './InjectionId.ts';
import type { SymbolEntry } from './SymbolEntry.ts';
import { Scope } from './Scope.ts';
import { symbolKey, sameSymbol, BUILTIN_SPAN, CORE_BUILTIN_TYPES, CORE_CALLABLE_BUILTIN_TYPES, CORE_BUILTIN_OPS } from './symbols.ts';

export class SymbolTable {
  private nextSymId = 1;
  private nextInjectionId = 1;
  private readonly symbols = new Map<string, SymbolEntry>();
  /** variant SymbolKey -> all InjectionIds (O9: one payload in multiple sealed sums). */
  private readonly variantInjections = new Map<string, InjectionId[]>();
  /** sealed parent SymbolKey -> ordered InjectionIds of its variants. */
  private readonly sealedVariants = new Map<string, InjectionId[]>();
  private preludeScopeCache: Scope | null = null;

  createSymbol(
    moduleName: string,
    info: Omit<SymbolEntry, 'sym'>,
  ): SymbolEntry {
    const sym: SymbolId = { module: moduleName, id: this.nextSymId++ };
    const entry: SymbolEntry = { sym, ...info };
    this.symbols.set(symbolKey(sym), entry);
    return entry;
  }

  get(sym: SymbolId): SymbolEntry | undefined {
    return this.symbols.get(symbolKey(sym));
  }

  all(): readonly SymbolEntry[] {
    return [...this.symbols.values()];
  }

  /**
   * Registers a canonical (Vi, S) injection per O9 / [IND-VAR-000].
   * Allows a single payload type Vi to belong to multiple distinct sealed sums S,
   * while rejecting duplicate variants within the same sealed sum (E3001).
   */
  registerSealedVariant(
    variant: SymbolId,
    sealedParent: SymbolId,
    span: SourceSpan,
  ): InjectionId {
    const parentKey = symbolKey(sealedParent);
    const existingChildren = this.sealedVariants.get(parentKey) ?? [];
    if (existingChildren.some((inj) => sameSymbol(inj.variant, variant))) {
      throw new DeduktDiagnosticError(
        'E3001',
        span,
        'duplicate variant in the same sealed declaration',
      );
    }

    const inj: InjectionId = {
      id: this.nextInjectionId++,
      variant,
      sealedParent,
    };

    existingChildren.push(inj);
    this.sealedVariants.set(parentKey, existingChildren);

    const varKey = symbolKey(variant);
    const varList = this.variantInjections.get(varKey) ?? [];
    varList.push(inj);
    this.variantInjections.set(varKey, varList);

    return inj;
  }

  getInjectionsForVariant(variant: SymbolId): readonly InjectionId[] {
    return this.variantInjections.get(symbolKey(variant)) ?? [];
  }

  getInjection(variant: SymbolId, sealedParent: SymbolId): InjectionId | undefined {
    const list = this.variantInjections.get(symbolKey(variant));
    return list?.find((inj) => sameSymbol(inj.sealedParent, sealedParent));
  }

  getVariantsOfSealed(sealedParent: SymbolId): readonly InjectionId[] {
    return this.sealedVariants.get(symbolKey(sealedParent)) ?? [];
  }

  /** Creates a prelude scope populated with Core built-in types and operators. */
  createPreludeScope(): Scope {
    if (this.preludeScopeCache) return this.preludeScopeCache;
    const prelude = new Scope('prelude', null);
    for (const tyName of CORE_BUILTIN_TYPES) {
      const entry = this.createSymbol('dedukt.core', {
        name: tyName,
        kind: 'BuiltinType',
        isLocal: false,
        isMut: false,
        isCallable: CORE_CALLABLE_BUILTIN_TYPES.has(tyName),
        signatureKey: null,
        span: BUILTIN_SPAN,
      });
      prelude.define(entry);
    }
    for (const opName of CORE_BUILTIN_OPS) {
      const entry = this.createSymbol('dedukt.core', {
        name: opName,
        kind: 'BuiltinOp',
        isLocal: false,
        isMut: false,
        isCallable: true,
        signatureKey: null,
        span: BUILTIN_SPAN,
      });
      prelude.define(entry);
    }
    this.preludeScopeCache = prelude;
    return prelude;
  }
}
