import type { AbstractDecl, CatchClause, Decl, GenericParam, Ident, InspectionExpr, MemberAccess, ModuleNode, MultiBind, NamedType, NotationDecl, Param, Pattern, SealedVariantRef, Stmt } from '../ast/index.ts';
import { Scope, SymbolTable, type InjectionId, type SymbolEntry, type SymbolId, type UfcsCandidateList } from './index.ts';
import { ScopedNotationPool, type NotationDetail, type NotationEntry, type NotationInfo } from '../notation/index.ts';

// ============================================================================
// Resolution Output & Options
// ============================================================================

export interface ResolvedModule {
  readonly module: ModuleNode;
  readonly moduleName: string;
  readonly symbols: SymbolTable;
  readonly rootScope: Scope;
  readonly declSymbols: Map<Decl | Stmt, SymbolId>;
  readonly multiBindSymbols: Map<MultiBind, (SymbolId | null)[]>;
  readonly abstractSymbols: Map<AbstractDecl, SymbolId[]>;
  readonly identRefs: Map<Ident, SymbolEntry[]>;
  readonly typeRefs: Map<NamedType, SymbolId>;
  readonly sealedVariantRefs: Map<SealedVariantRef, InjectionId>;
  readonly memberCandidates: Map<MemberAccess, UfcsCandidateList>;
  readonly patternCtors: Map<Pattern, SymbolId>;
  readonly patternBinders: Map<Pattern, SymbolId>;
  readonly paramSymbols: Map<Param, SymbolId>;
  readonly catchBinderSymbols: Map<CatchClause, SymbolId>;
  readonly typeParamSymbols: Map<GenericParam, SymbolId[]>;
  readonly notationPool: ScopedNotationPool;
  readonly contextNotationPools: Map<string, ScopedNotationPool>;
  readonly notationDecls: Map<NotationDecl, NotationEntry>;
  readonly inspections: Map<InspectionExpr, readonly NotationInfo[] | readonly NotationDetail[]>;
}
