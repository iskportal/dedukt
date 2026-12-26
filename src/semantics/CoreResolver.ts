import type { AbstractDecl, Annotation, BlockExpr, CatchClause, Constraint, ContextDecl, Decl, DefDecl, Expr, GenericParam, Ident, InspectionExpr, LambdaExpr, MemberAccess, ModuleNode, MultiBind, MutBind, NamedType, NotationDecl, Param, Pattern, SealedDecl, SealedVariantRef, SourceSpan, Stmt, TypeExpr, UsingDecl, ValBind, WhenExpr } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { Scope, SymbolTable, functionParamSignatureKey, symbolKey, type InjectionId, type SymbolEntry, type SymbolId, type UfcsCandidateList } from './index.ts';
import { ScopedNotationPool, createCoreNotationPool, type NotationDetail, type NotationEntry, type NotationInfo } from '../notation/index.ts';
import type { ResolvedModule } from './ResolvedModule.ts';
import type { ResolveOptions } from './ResolveOptions.ts';
import { extractDottedPath } from './resolve.ts';

// ============================================================================
// Core Resolver Implementation
// ============================================================================

export class CoreResolver {
  private readonly mod: ModuleNode;
  private readonly moduleName: string;
  private readonly symbols: SymbolTable;
  private readonly preludeScope: Scope;
  private readonly rootScope: Scope;
  private readonly externalModules: ReadonlyMap<string, ResolvedModule>;

  private readonly declSymbols = new Map<Decl | Stmt, SymbolId>();
  private readonly multiBindSymbols = new Map<MultiBind, (SymbolId | null)[]>();
  private readonly abstractSymbols = new Map<AbstractDecl, SymbolId[]>();
  private readonly identRefs = new Map<Ident, SymbolEntry[]>();
  private readonly typeRefs = new Map<NamedType, SymbolId>();
  private readonly sealedVariantRefs = new Map<SealedVariantRef, InjectionId>();
  private readonly memberCandidates = new Map<MemberAccess, UfcsCandidateList>();
  private readonly patternCtors = new Map<Pattern, SymbolId>();
  private readonly patternBinders = new Map<Pattern, SymbolId>();
  private readonly paramSymbols = new Map<Param, SymbolId>();
  private readonly catchBinderSymbols = new Map<CatchClause, SymbolId>();
  private readonly typeParamSymbols = new Map<GenericParam, SymbolId[]>();
  private readonly coreNotationPool: ScopedNotationPool;
  private readonly rootNotationPool: ScopedNotationPool;
  private readonly scopeNotationPools = new WeakMap<Scope, ScopedNotationPool>();
  private readonly contextNotationPools = new Map<string, ScopedNotationPool>();
  private readonly notationDecls = new Map<NotationDecl, NotationEntry>();
  private readonly inspections = new Map<
    InspectionExpr,
    readonly NotationInfo[] | readonly NotationDetail[]
  >();

  /**
   * Tracks non-function value declarations in a context/module that have been
   * seen syntactically but whose initializers have not yet completed ([DECL-SCOPE-002]).
   */
  private readonly uninitializedByScope = new WeakMap<Scope, Set<string>>();

  constructor(mod: ModuleNode, options: ResolveOptions) {
    this.mod = mod;
    this.moduleName = mod.pkg ?? options.defaultModuleName ?? '<script>';
    this.symbols = options.symbols ?? new SymbolTable();
    this.preludeScope = this.symbols.createPreludeScope();
    this.rootScope = new Scope('module', this.preludeScope);
    this.externalModules = options.externalModules ?? new Map();
    this.coreNotationPool = createCoreNotationPool();
    this.rootNotationPool = new ScopedNotationPool(
      'module',
      { name: this.moduleName },
      this.coreNotationPool,
    );
    this.scopeNotationPools.set(this.preludeScope, this.coreNotationPool);
    this.scopeNotationPools.set(this.rootScope, this.rootNotationPool);
  }

  private getNotationPool(scope: Scope): ScopedNotationPool {
    let cur: Scope | null = scope;
    while (cur !== null) {
      const pool = this.scopeNotationPools.get(cur);
      if (pool) return pool;
      cur = cur.parent;
    }
    return this.rootNotationPool;
  }

  resolve(): ResolvedModule {
    // 1. Two-pass resolution of top-level declarations ([DECL-SCOPE-002]),
    // deferring top-level function DefDecl bodies until after script ValBinds
    // are registered sequentially so functions in an unnamed context can
    // reference module-level constants without breaking sequential script order.
    const deferredFnDefs: { decl: DefDecl; entry: SymbolEntry; uninit: Set<string> }[] = [];
    this.resolveDeclarationBlock(this.mod.decls, this.rootScope, null, deferredFnDefs);

    // 2. Sequential resolution of top-level unnamed context script (O13.7 / [EXEC-INIT-001])
    for (const stmt of this.mod.script) {
      this.resolveStmt(stmt, this.rootScope);
    }

    // 3. Resolve deferred top-level function DefDecl bodies
    for (const { decl, entry, uninit } of deferredFnDefs) {
      this.resolveDefDecl(decl, entry, this.rootScope, null, uninit);
    }

    return {
      module: this.mod,
      moduleName: this.moduleName,
      symbols: this.symbols,
      rootScope: this.rootScope,
      declSymbols: this.declSymbols,
      multiBindSymbols: this.multiBindSymbols,
      abstractSymbols: this.abstractSymbols,
      identRefs: this.identRefs,
      typeRefs: this.typeRefs,
      sealedVariantRefs: this.sealedVariantRefs,
      memberCandidates: this.memberCandidates,
      patternCtors: this.patternCtors,
      patternBinders: this.patternBinders,
      paramSymbols: this.paramSymbols,
      catchBinderSymbols: this.catchBinderSymbols,
      typeParamSymbols: this.typeParamSymbols,
      notationPool: this.rootNotationPool,
      contextNotationPools: this.contextNotationPools,
      notationDecls: this.notationDecls,
      inspections: this.inspections,
    };
  }

  // --------------------------------------------------------------------------
  // Two-Pass Declaration Block (Top-Level & ContextDecl)
  // --------------------------------------------------------------------------

  private resolveDeclarationBlock(
    items: readonly (Decl | Stmt)[],
    scope: Scope,
    ownerContext: SymbolEntry | null,
    deferredFnDefs?: { decl: DefDecl; entry: SymbolEntry; uninit: Set<string> }[],
  ): void {
    const uninit = new Set<string>();
    this.uninitializedByScope.set(scope, uninit);

    const predeclared = new Map<Decl, SymbolEntry>();

    // Pass 1: Pre-declare ContextDecl, SealedDecl, AbstractDecl, and
    // function-typed DefDecl so types & function signatures can mutually recurse.
    for (const item of items) {
      if (item.kind === 'ContextDecl') {
        const entry = this.symbols.createSymbol(this.moduleName, {
          name: item.name,
          kind: 'Context',
          isLocal: item.isLocal,
          isMut: false,
          isCallable: true, // Templates are constructors ([CTX-INST-004])
          signatureKey: null,
          span: item.span,
          declNode: item,
          members: new Map(),
          reexports: new Map(),
        });
        scope.define(entry);
        this.recordContextMember(ownerContext, entry);
        this.declSymbols.set(item, entry.sym);
        predeclared.set(item, entry);
      } else if (item.kind === 'SealedDecl') {
        const entry = this.symbols.createSymbol(this.moduleName, {
          name: item.name,
          kind: 'Sealed',
          isLocal: item.isLocal,
          isMut: false,
          isCallable: false,
          signatureKey: null,
          span: item.span,
          declNode: item,
        });
        scope.define(entry);
        this.recordContextMember(ownerContext, entry);
        this.declSymbols.set(item, entry.sym);
        predeclared.set(item, entry);
      } else if (item.kind === 'DefDecl' && item.typeAnn?.kind === 'FunctionType') {
        const entry = this.symbols.createSymbol(this.moduleName, {
          name: item.name,
          kind: 'Def',
          isLocal: item.isLocal,
          isMut: item.isMut,
          isCallable: true,
          signatureKey: functionParamSignatureKey(item.typeAnn),
          span: item.span,
          declNode: item,
        });
        scope.define(entry);
        this.recordContextMember(ownerContext, entry);
        this.declSymbols.set(item, entry.sym);
        predeclared.set(item, entry);
      } else if (item.kind === 'AbstractDecl') {
        const syms: SymbolId[] = [];
        for (const name of item.names) {
          if (name === '_') continue;
          const entry = this.symbols.createSymbol(this.moduleName, {
            name,
            kind: 'Abstract',
            isLocal: item.isLocal,
            isMut: item.isMut,
            isCallable: false,
            signatureKey: null,
            span: item.span,
            declNode: item,
          });
          scope.define(entry);
          this.recordContextMember(ownerContext, entry);
          syms.push(entry.sym);
        }
        this.abstractSymbols.set(item, syms);
      } else if (item.kind === 'DefDecl') {
        // Non-function value declaration: pre-declare for deferred function bodies
        // while marking uninitialized for eager value initializers ([DECL-SCOPE-002]).
        const entry = this.symbols.createSymbol(this.moduleName, {
          name: item.name,
          kind: 'Def',
          isLocal: item.isLocal,
          isMut: item.isMut,
          isCallable: item.init.kind === 'LambdaExpr',
          signatureKey: null,
          span: item.span,
          declNode: item,
        });
        scope.define(entry);
        this.recordContextMember(ownerContext, entry);
        this.declSymbols.set(item, entry.sym);
        predeclared.set(item, entry);
        uninit.add(item.name);
      }
    }

    // Pass 2: Process declarations and statements in textual order.
    for (const item of items) {
      switch (item.kind) {
        case 'UsingDecl':
          this.resolveUsingDecl(item, scope, ownerContext);
          break;
        case 'ContextDecl':
          this.resolveContextDecl(item, predeclared.get(item)!, scope);
          break;
        case 'SealedDecl':
          this.resolveSealedDecl(item, predeclared.get(item)!, scope);
          break;
        case 'DefDecl': {
          const pre = predeclared.get(item) ?? null;
          if (deferredFnDefs && pre && item.typeAnn?.kind === 'FunctionType') {
            deferredFnDefs.push({ decl: item, entry: pre, uninit });
          } else {
            this.resolveDefDecl(item, pre, scope, ownerContext, uninit);
          }
          break;
        }
        case 'AbstractDecl':
          this.resolveAbstractDecl(item, scope);
          break;
        case 'NotationDecl':
          this.resolveNotationDecl(item, scope);
          break;
        default:
          this.resolveStmt(item, scope);
          break;
      }
    }
  }

  private recordContextMember(
    ownerContext: SymbolEntry | null,
    entry: SymbolEntry,
  ): void {
    if (!ownerContext?.members) return;
    const list = ownerContext.members.get(entry.name) ?? [];
    list.push(entry);
    ownerContext.members.set(entry.name, list);
  }

  // --------------------------------------------------------------------------
  // Individual Declarations
  // --------------------------------------------------------------------------

  private resolveUsingDecl(
    decl: UsingDecl,
    scope: Scope,
    ownerContext: SymbolEntry | null,
  ): void {
    this.resolveAnnotations(decl.annotations, scope);

    // Try external module first if target is a qualified path matching a package
    const dotted = extractDottedPath(decl.target);
    if (dotted && this.externalModules.has(dotted)) {
      const extMod = this.externalModules.get(dotted)!;
      const sourceKey = `pkg:${dotted}`;
      for (const [, entries] of extMod.rootScope.declared) {
        for (const entry of entries) {
          if (entry.isLocal) continue;
          scope.addImport(entry, sourceKey);
          if (ownerContext?.reexports && !decl.isLocal) {
            const list = ownerContext.reexports.get(entry.name) ?? [];
            list.push(entry);
            ownerContext.reexports.set(entry.name, list);
          }
        }
      }
      this.getNotationPool(scope).importFrom(extMod.notationPool, decl.isLocal, decl.span);
      return;
    }

    // Single-symbol / member import `using a.b.Name;` where `a.b` is an external module
    if (dotted && dotted.includes('.')) {
      const lastDot = dotted.lastIndexOf('.');
      const parentPkg = dotted.slice(0, lastDot);
      const memberName = dotted.slice(lastDot + 1);
      if (this.externalModules.has(parentPkg)) {
        const extMod = this.externalModules.get(parentPkg)!;
        const entries = extMod.rootScope.declared.get(memberName);
        if (!entries || entries.length === 0) {
          throw new DeduktDiagnosticError(
            'E3006',
            decl.target.span,
            `symbol '${memberName}' not found in package '${parentPkg}'`,
          );
        }
        const publicEntries = entries.filter((e) => !e.isLocal);
        if (publicEntries.length === 0) {
          throw new DeduktDiagnosticError(
            'E3003',
            decl.target.span,
            `cannot import local declaration '${memberName}' from package '${parentPkg}'`,
          );
        }
        const sourceKey = `pkg:${parentPkg}.${memberName}`;
        for (const entry of publicEntries) {
          scope.addImport(entry, sourceKey);
          if (ownerContext?.reexports && !decl.isLocal) {
            const list = ownerContext.reexports.get(entry.name) ?? [];
            list.push(entry);
            ownerContext.reexports.set(entry.name, list);
          }
          if (entry.kind === 'Context') {
            const ctxPool = extMod.contextNotationPools.get(symbolKey(entry.sym));
            if (ctxPool) {
              this.getNotationPool(scope).importFrom(ctxPool, decl.isLocal, decl.span);
            }
          }
        }
        return;
      }
    }

    // Otherwise resolve target as a Context expression
    this.resolveExpr(decl.target, scope);
    const targetCtx = this.resolveStaticContextExpr(decl.target, scope);
    if (!targetCtx) {
      throw new DeduktDiagnosticError(
        'E3006',
        decl.target.span,
        `cannot resolve 'using' target to a context or package`,
      );
    }

    const sourceKey = symbolKey(targetCtx.sym);
    const importMember = (entry: SymbolEntry): void => {
      if (entry.isLocal) return; // [MOD-USE-001]: public members only
      scope.addImport(entry, sourceKey);
      // [MOD-USE-002]: inside a named context, non-local `using` re-exports
      if (ownerContext?.reexports && !decl.isLocal) {
        const list = ownerContext.reexports.get(entry.name) ?? [];
        list.push(entry);
        ownerContext.reexports.set(entry.name, list);
      }
    };

    if (targetCtx.members) {
      for (const entries of targetCtx.members.values()) {
        for (const entry of entries) importMember(entry);
      }
    }
    if (targetCtx.reexports) {
      for (const entries of targetCtx.reexports.values()) {
        for (const entry of entries) importMember(entry);
      }
    }

    // [PATL-ACT-001]: Activate public & re-exported notations from targetCtx
    const targetPool = this.contextNotationPools.get(symbolKey(targetCtx.sym));
    if (targetPool) {
      this.getNotationPool(scope).importFrom(targetPool, decl.isLocal, decl.span);
    }
  }

  private resolveContextDecl(
    decl: ContextDecl,
    entry: SymbolEntry,
    parentScope: Scope,
  ): void {
    this.resolveAnnotations(decl.annotations, parentScope);
    const ctxScope = new Scope('context', parentScope, entry.sym);
    const ctxPool = new ScopedNotationPool(
      'context',
      { name: entry.name, sym: entry.sym },
      this.getNotationPool(parentScope),
    );
    this.scopeNotationPools.set(ctxScope, ctxPool);
    this.contextNotationPools.set(symbolKey(entry.sym), ctxPool);
    this.declareGenericParams(decl.genericParams, ctxScope);
    for (const c of decl.constraints) {
      this.resolveConstraint(c, ctxScope);
    }
    this.resolveDeclarationBlock(decl.members, ctxScope, entry);
  }

  private resolveNotationDecl(decl: NotationDecl, scope: Scope): void {
    this.resolveAnnotations(decl.annotations, scope);

    // Resolve type and property constraints on explicit metavariables in enclosing scope
    for (const mv of decl.metavars) {
      for (const ty of mv.typeConstraints) {
        this.resolveTypeExpr(ty, scope);
      }
      for (const prop of mv.propertyConstraints) {
        this.resolveTypeExpr(prop, scope);
      }
    }

    // Verify any surface pattern constants exist in enclosing scope
    for (const constName of decl.patternConstants) {
      const found = scope.lookup(constName, decl.span);
      if (!found) {
        throw new DeduktDiagnosticError(
          'E3006',
          decl.span,
          `undefined notation pattern constant '${constName}'`,
        );
      }
    }

    // Bind metavariables in a temporary scope to resolve the canonical target & guard
    const metaScope = new Scope('block', scope);
    for (const mv of decl.metavars) {
      const mvEntry = this.symbols.createSymbol(this.moduleName, {
        name: mv.name,
        kind: 'Param',
        isLocal: true,
        isMut: false,
        isCallable: mv.category === 'Name',
        signatureKey: null,
        span: mv.span,
      });
      metaScope.define(mvEntry);
    }

    this.resolveExpr(decl.target, metaScope);
    if (decl.guard) {
      this.resolveExpr(decl.guard, metaScope);
    }

    // Extract primary target symbol if available
    let targetSym: SymbolId | undefined;
    const headExpr = decl.target.kind === 'CallExpr' ? decl.target.callee : decl.target;
    if (headExpr.kind === 'Ident') {
      const refs = this.identRefs.get(headExpr);
      if (refs && refs.length > 0) targetSym = refs[0].sym;
    }

    const entry = this.getNotationPool(scope).addNotationDecl(decl, { targetSym });
    this.notationDecls.set(decl, entry);
  }

  private resolveSealedDecl(
    decl: SealedDecl,
    entry: SymbolEntry,
    parentScope: Scope,
  ): void {
    this.resolveAnnotations(decl.annotations, parentScope);
    const sigScope = new Scope('block', parentScope);
    this.declareGenericParams(decl.genericParams, sigScope);
    for (const c of decl.constraints) {
      this.resolveConstraint(c, sigScope);
    }

    for (const variantRef of decl.variants) {
      const targetEntry = this.resolveQualifiedTypeName(
        variantRef.name,
        variantRef.span,
        sigScope,
      );
      for (const ta of variantRef.typeArgs) {
        this.resolveTypeExpr(ta.type, sigScope);
      }
      // O9 / [IND-VAR-000]: register distinct (Vi, S) injection ID
      const inj = this.symbols.registerSealedVariant(
        targetEntry.sym,
        entry.sym,
        variantRef.span,
      );
      this.sealedVariantRefs.set(variantRef, inj);
    }
  }

  private resolveDefDecl(
    decl: DefDecl,
    predeclared: SymbolEntry | null,
    scope: Scope,
    ownerContext: SymbolEntry | null,
    uninit: Set<string>,
  ): void {
    this.resolveAnnotations(decl.annotations, scope);

    if (predeclared !== null && decl.typeAnn?.kind === 'FunctionType') {
      // Function declaration: generic params + parameter list in scope for body ([PAR-BLOCK-002])
      const fnScope = new Scope('function', scope);
      this.declareGenericParams(decl.genericParams, fnScope);
      for (const c of decl.constraints) {
        this.resolveConstraint(c, fnScope);
      }
      for (const param of decl.typeAnn.params) {
        this.resolveTypeExpr(param.type, fnScope);
        if (param.name !== null && param.name !== '_') {
          const pEntry = this.symbols.createSymbol(this.moduleName, {
            name: param.name,
            kind: 'Param',
            isLocal: true,
            isMut: false,
            isCallable: param.type.kind === 'FunctionType',
            signatureKey: functionParamSignatureKey(param.type),
            span: param.span,
            declNode: param,
          });
          fnScope.define(pEntry);
          this.paramSymbols.set(param, pEntry.sym);
        }
      }
      this.resolveTypeExpr(decl.typeAnn.returnType, fnScope);
      this.resolveExpr(decl.init, fnScope);
      return;
    }

    // Non-function value declaration: resolve initializer BEFORE binding ([DECL-SCOPE-002])
    const sigScope =
      decl.genericParams.length > 0 ? new Scope('block', scope) : scope;
    if (decl.genericParams.length > 0) {
      this.declareGenericParams(decl.genericParams, sigScope);
    }
    for (const c of decl.constraints) {
      this.resolveConstraint(c, sigScope);
    }
    this.resolveExpr(decl.init, sigScope);

    // Initializer completed: remove from uninitialized set.
    uninit.delete(decl.name);
    if (predeclared === null) {
      const entry = this.symbols.createSymbol(this.moduleName, {
        name: decl.name,
        kind: 'Def',
        isLocal: decl.isLocal,
        isMut: decl.isMut,
        isCallable: decl.init.kind === 'LambdaExpr',
        signatureKey: null,
        span: decl.span,
        declNode: decl,
      });
      scope.define(entry);
      this.recordContextMember(ownerContext, entry);
      this.declSymbols.set(decl, entry.sym);
    }
  }

  private resolveAbstractDecl(decl: AbstractDecl, scope: Scope): void {
    this.resolveAnnotations(decl.annotations, scope);
    const sigScope =
      decl.genericParams.length > 0 ? new Scope('block', scope) : scope;
    if (decl.genericParams.length > 0) {
      this.declareGenericParams(decl.genericParams, sigScope);
    }
    for (const c of decl.constraints) {
      this.resolveConstraint(c, sigScope);
    }
  }

  private declareGenericParams(params: readonly GenericParam[], scope: Scope): void {
    for (const gp of params) {
      const syms: SymbolId[] = [];
      for (const name of gp.names) {
        if (name === '_') continue;
        const entry = this.symbols.createSymbol(this.moduleName, {
          name,
          kind: 'TypeParam',
          isLocal: true,
          isMut: false,
          isCallable: false,
          signatureKey: null,
          span: gp.span,
          declNode: gp,
        });
        scope.define(entry);
        syms.push(entry.sym);
      }
      this.typeParamSymbols.set(gp, syms);
    }
    for (const gp of params) {
      for (const c of gp.constraints) {
        this.resolveConstraint(c, scope);
      }
    }
  }

  private resolveConstraint(c: Constraint, scope: Scope): void {
    for (const t of c.types) {
      this.resolveTypeExpr(t, scope);
    }
  }

  private resolveAnnotations(anns: readonly Annotation[], scope: Scope): void {
    for (const ann of anns) {
      for (const arg of ann.args) {
        this.resolveExpr(arg.value, scope);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Statements
  // --------------------------------------------------------------------------

  private resolveStmt(stmt: Stmt, scope: Scope): void {
    switch (stmt.kind) {
      case 'ValBind':
        this.resolveValBind(stmt, scope);
        break;
      case 'MutBind':
        this.resolveMutBind(stmt, scope);
        break;
      case 'MultiBind':
        this.resolveMultiBind(stmt, scope);
        break;
      case 'ReturnExpr':
        if (!scope.isInsideFunction()) {
          throw new DeduktDiagnosticError(
            'E3010',
            stmt.span,
            "'return' is only valid inside a function body",
          );
        }
        if (stmt.value) this.resolveExpr(stmt.value, scope);
        break;
      case 'ThrowExpr':
        this.resolveExpr(stmt.value, scope);
        break;
      case 'ExprStmt':
        this.resolveExpr(stmt.expr, scope);
        break;
      case 'DeclStmt':
        this.resolveDeclarationBlock([stmt.decl], scope, null);
        break;
      case 'AssignStmt': {
        this.resolveExpr(stmt.target, scope);
        const refs = this.identRefs.get(stmt.target);
        if (refs && refs.length > 0 && !refs[0].isMut) {
          throw new DeduktDiagnosticError(
            'E4020',
            stmt.target.span,
            `cannot reassign immutable binding '${stmt.target.name}' (declare with 'mut')`,
          );
        }
        this.resolveExpr(stmt.value, scope);
        break;
      }
      case 'WhileStmt': {
        this.resolveExpr(stmt.cond, scope);
        this.resolveExpr(stmt.body, scope);
        break;
      }
    }
  }

  private resolveValBind(stmt: ValBind, scope: Scope): void {
    if (stmt.typeAnn) this.resolveTypeExpr(stmt.typeAnn, scope);
    this.resolveExpr(stmt.init, scope);
    if (stmt.name === '_') return;
    const entry = this.symbols.createSymbol(this.moduleName, {
      name: stmt.name,
      kind: 'Val',
      isLocal: stmt.isLocal,
      isMut: false,
      isCallable:
        stmt.init.kind === 'LambdaExpr' || stmt.typeAnn?.kind === 'FunctionType',
      signatureKey: functionParamSignatureKey(stmt.typeAnn),
      span: stmt.span,
      declNode: stmt,
    });
    scope.define(entry);
    this.declSymbols.set(stmt, entry.sym);
  }

  private resolveMutBind(stmt: MutBind, scope: Scope): void {
    if (stmt.typeAnn) this.resolveTypeExpr(stmt.typeAnn, scope);
    this.resolveExpr(stmt.init, scope);
    if (stmt.name === '_') return;
    const entry = this.symbols.createSymbol(this.moduleName, {
      name: stmt.name,
      kind: 'Mut',
      isLocal: stmt.isLocal,
      isMut: true,
      isCallable:
        stmt.init.kind === 'LambdaExpr' || stmt.typeAnn?.kind === 'FunctionType',
      signatureKey: null,
      span: stmt.span,
      declNode: stmt,
    });
    scope.define(entry);
    this.declSymbols.set(stmt, entry.sym);
  }

  private resolveMultiBind(stmt: MultiBind, scope: Scope): void {
    if (stmt.typeAnn) this.resolveTypeExpr(stmt.typeAnn, scope);
    this.resolveExpr(stmt.init, scope);

    const syms: (SymbolId | null)[] = [];
    for (const name of stmt.names) {
      if (name === '_') {
        syms.push(null);
        continue;
      }
      const entry = this.symbols.createSymbol(this.moduleName, {
        name,
        kind: stmt.isMut ? 'Mut' : 'Val',
        isLocal: stmt.isLocal,
        isMut: stmt.isMut,
        isCallable: stmt.typeAnn?.kind === 'FunctionType',
        signatureKey: null,
        span: stmt.span,
        declNode: stmt,
      });
      // scope.define rejects duplicate names within the same MultiBind or scope (E3001)
      scope.define(entry);
      syms.push(entry.sym);
    }
    this.multiBindSymbols.set(stmt, syms);
  }

  // --------------------------------------------------------------------------
  // Expressions
  // --------------------------------------------------------------------------

  private resolveExpr(expr: Expr, scope: Scope): void {
    switch (expr.kind) {
      case 'IntLit':
      case 'FloatLit':
      case 'BoolLit':
      case 'CharLit':
      case 'StringLit':
      case 'UnitLit':
        return;

      case 'Ident': {
        this.checkNotUninitialized(expr.name, expr.span, scope);
        const found = scope.lookup(expr.name, expr.span);
        if (!found) {
          throw new DeduktDiagnosticError(
            'E3006',
            expr.span,
            `undefined identifier '${expr.name}'`,
          );
        }
        this.identRefs.set(expr, found);
        return;
      }

      case 'TupleExpr':
        for (const ta of expr.typeArgs) this.resolveTypeExpr(ta.type, scope);
        for (const el of expr.elements) this.resolveExpr(el, scope);
        return;

      case 'BlockExpr':
        this.resolveBlockExpr(expr, scope);
        return;

      case 'IfExpr':
        this.resolveExpr(expr.cond, scope);
        this.resolveBlockExpr(expr.thenBranch, scope);
        if (expr.elseBranch.kind === 'BlockExpr') {
          this.resolveBlockExpr(expr.elseBranch, scope);
        } else if (expr.elseBranch.kind === 'IfExpr') {
          this.resolveExpr(expr.elseBranch, scope);
        }
        return;

      case 'WhenExpr':
        this.resolveWhenExpr(expr, scope);
        return;

      case 'CallExpr':
        this.resolveExpr(expr.callee, scope);
        for (const ta of expr.typeArgs) this.resolveTypeExpr(ta.type, scope);
        for (const arg of expr.args) this.resolveExpr(arg.value, scope);
        return;

      case 'LambdaExpr':
        this.resolveLambdaExpr(expr, scope);
        return;

      case 'MemberAccess':
        this.resolveMemberAccess(expr, scope);
        return;

      case 'IndexExpr':
        this.resolveExpr(expr.receiver, scope);
        for (const idx of expr.indices) this.resolveExpr(idx, scope);
        return;

      case 'ReturnExpr':
        if (!scope.isInsideFunction()) {
          throw new DeduktDiagnosticError(
            'E3010',
            expr.span,
            "'return' is only valid inside a function body",
          );
        }
        if (expr.value) this.resolveExpr(expr.value, scope);
        return;

      case 'ThrowExpr':
        this.resolveExpr(expr.value, scope);
        return;

      case 'TryExpr': {
        this.resolveBlockExpr(expr.body, scope);
        for (const c of expr.catches) {
          this.resolveTypeExpr(c.errorType, scope);
          const catchScope = new Scope('block', scope);
          if (c.binder !== null) {
            const entry = this.symbols.createSymbol(this.moduleName, {
              name: c.binder,
              kind: 'Val',
              isLocal: true,
              isMut: false,
              isCallable: false,
              signatureKey: null,
              span: c.span,
            });
            catchScope.define(entry);
            this.catchBinderSymbols.set(c, entry.sym);
          }
          this.resolveBlockExpr(c.body, catchScope);
        }
        if (expr.finallyBlock) {
          this.resolveBlockExpr(expr.finallyBlock, scope);
        }
        return;
      }

      case 'MacroSymExpr':
        return;

      case 'CircumfixExpr':
        for (const arg of expr.args) this.resolveExpr(arg, scope);
        return;

      case 'SubscriptExpr':
      case 'SuperscriptExpr':
        this.resolveExpr(expr.base, scope);
        for (const arg of expr.args) this.resolveExpr(arg.value, scope);
        return;

      case 'JuxtaChain':
        for (const factor of expr.factors) this.resolveExpr(factor, scope);
        return;

      case 'QuoteExpr':
        this.resolveExpr(expr.inner, scope);
        return;

      case 'SpliceExpr':
        this.resolveExpr(expr.metaExpr, scope);
        return;

      case 'InspectionExpr': {
        for (const att of expr.operator.attachments) {
          for (const arg of att.args) this.resolveExpr(arg.value, scope);
        }
        const pool = this.getNotationPool(scope);
        this.inspections.set(expr, pool.inspect(expr.operator.text, expr.level));
        return;
      }

      case 'SurfaceOpChain':
        for (const seg of expr.segments) {
          for (const op of [...seg.leadingOps, ...seg.trailingOps]) {
            for (const att of op.attachments) {
              for (const arg of att.args) this.resolveExpr(arg.value, scope);
            }
          }
          for (const operand of seg.operands) {
            this.resolveExpr(operand, scope);
          }
          for (const sep of seg.separators) {
            if (sep.kind === 'OpSep') {
              for (const op of sep.operators) {
                for (const att of op.attachments) {
                  for (const arg of att.args) this.resolveExpr(arg.value, scope);
                }
              }
            } else if (sep.kind === 'IsSep') {
              this.resolveTypeExpr(sep.targetType, scope);
            }
          }
        }
        return;
    }
  }

  private resolveBlockExpr(block: BlockExpr, parentScope: Scope): void {
    const blkScope = new Scope('block', parentScope);
    const parentPool = this.getNotationPool(parentScope);
    this.scopeNotationPools.set(
      blkScope,
      new ScopedNotationPool('block', parentPool.origin, parentPool),
    );
    for (const stmt of block.stmts) {
      this.resolveStmt(stmt, blkScope);
    }
    this.resolveExpr(block.result, blkScope);
  }

  private resolveLambdaExpr(lam: LambdaExpr, parentScope: Scope): void {
    const fnScope = new Scope('function', parentScope);
    for (const param of lam.params) {
      this.resolveTypeExpr(param.type, fnScope);
      if (param.name !== null && param.name !== '_') {
        const entry = this.symbols.createSymbol(this.moduleName, {
          name: param.name,
          kind: 'Param',
          isLocal: true,
          isMut: false,
          isCallable: param.type.kind === 'FunctionType',
          signatureKey: functionParamSignatureKey(param.type),
          span: param.span,
          declNode: param,
        });
        fnScope.define(entry);
        this.paramSymbols.set(param, entry.sym);
      }
    }
    this.resolveTypeExpr(lam.returnType, fnScope);
    // Resolve body statements directly in fnScope (or child block)
    this.resolveBlockExpr(lam.body, fnScope);
  }

  private resolveWhenExpr(when: WhenExpr, scope: Scope): void {
    if (when.scrutinee) {
      this.resolveExpr(when.scrutinee, scope);
    }
    for (const branch of when.branches) {
      const branchScope = new Scope('branch', scope);
      for (const pat of branch.patterns) {
        this.resolvePattern(pat, scope, branchScope);
      }
      if (branch.guard) {
        this.resolveExpr(branch.guard, branchScope);
      }
      this.resolveExpr(branch.body, branchScope);
    }
  }

  private resolvePattern(
    pat: Pattern,
    outerScope: Scope,
    branchScope: Scope,
  ): void {
    switch (pat.kind) {
      case 'WildPat':
      case 'LitPat':
        return;
      case 'TypeTestPat':
        this.resolveTypeExpr(pat.target, outerScope);
        return;
      case 'RangePat':
        this.resolveExpr(pat.collection, outerScope);
        return;
      case 'ExprPat':
        this.resolveExpr(pat.expr, outerScope);
        return;
      case 'DestructPat': {
        const ctorEntry = this.resolveQualifiedTypeName(
          pat.ctor,
          pat.span,
          outerScope,
        );
        this.patternCtors.set(pat, ctorEntry.sym);
        for (const sub of pat.subpats) {
          this.resolvePattern(sub, outerScope, branchScope);
        }
        return;
      }
      case 'BinderOrConstPat': {
        // [PAT-CTOR-001]: if name resolves to a Context/Sealed variant, treat as constructor.
        const existing = outerScope.lookup(pat.name, pat.span);
        if (
          existing &&
          existing.length === 1 &&
          (existing[0].kind === 'Context' || existing[0].kind === 'Sealed')
        ) {
          this.patternCtors.set(pat, existing[0].sym);
          return;
        }
        const entry = this.symbols.createSymbol(this.moduleName, {
          name: pat.name,
          kind: 'PatternBinder',
          isLocal: true,
          isMut: false,
          isCallable: false,
          signatureKey: null,
          span: pat.span,
          declNode: pat,
        });
        branchScope.define(entry);
        this.patternBinders.set(pat, entry.sym);
        return;
      }
    }
  }

  /**
   * Resolves a MemberAccess `receiver.member` and records its 3-tier UFCS
   * candidate list (Tier 1 direct members if receiver is a statically known
   * Context; Tier 2 lexical extensions; Tier 3 imported extensions).
   * Does not perform type-based overload selection (deferred to M4).
   */
  private resolveMemberAccess(expr: MemberAccess, scope: Scope): void {
    this.resolveExpr(expr.receiver, scope);

    const tier1Direct: SymbolEntry[] = [];
    const receiverCtx = this.resolveStaticContextExpr(expr.receiver, scope);
    if (receiverCtx) {
      const allowLocal = scope.isInsideContext(receiverCtx.sym);
      const direct = receiverCtx.members?.get(expr.member) ?? [];
      for (const m of direct) {
        if (!m.isLocal || allowLocal) {
          tier1Direct.push(m);
        }
      }
      const reexp = receiverCtx.reexports?.get(expr.member) ?? [];
      for (const m of reexp) {
        if (!tier1Direct.some((e) => symbolKey(e.sym) === symbolKey(m.sym))) {
          tier1Direct.push(m);
        }
      }
    }

    const { tier2Lexical, tier3Imported } = scope.collectExtensionCandidates(
      expr.member,
    );

    this.memberCandidates.set(expr, {
      memberName: expr.member,
      tier1Direct,
      tier2Lexical,
      tier3Imported,
    });
  }

  private resolveStaticContextExpr(
    expr: Expr,
    scope: Scope,
  ): SymbolEntry | null {
    if (expr.kind === 'Ident') {
      const refs = this.identRefs.get(expr);
      if (refs && refs.length === 1 && refs[0].kind === 'Context') {
        return refs[0];
      }
      return null;
    }
    if (expr.kind === 'MemberAccess') {
      const cands = this.memberCandidates.get(expr);
      if (
        cands &&
        cands.tier1Direct.length === 1 &&
        cands.tier1Direct[0].kind === 'Context'
      ) {
        return cands.tier1Direct[0];
      }
      // Fallback: check if receiver was a context and member is a nested context
      const parentCtx = this.resolveStaticContextExpr(expr.receiver, scope);
      if (parentCtx) {
        const direct = parentCtx.members?.get(expr.member) ?? [];
        const ctxMatch = direct.find(
          (m) =>
            m.kind === 'Context' &&
            (!m.isLocal || scope.isInsideContext(parentCtx.sym)),
        );
        if (ctxMatch) return ctxMatch;
      }
    }
    return null;
  }

  private checkNotUninitialized(
    name: string,
    span: SourceSpan,
    scope: Scope,
  ): void {
    let cur: Scope | null = scope;
    while (cur !== null) {
      // Deferred function bodies are not evaluated during enclosing value initialization.
      if (cur.kind === 'function') return;
      const uninit = this.uninitializedByScope.get(cur);
      if (uninit?.has(name)) {
        throw new DeduktDiagnosticError(
          'E3002',
          span,
          `use of '${name}' before its initializer has completed`,
        );
      }
      if (cur.declared.has(name)) return;
      cur = cur.parent;
    }
  }

  // --------------------------------------------------------------------------
  // Types
  // --------------------------------------------------------------------------

  private resolveTypeExpr(ty: TypeExpr, scope: Scope): void {
    switch (ty.kind) {
      case 'UnitType':
        return;
      case 'NamedType': {
        const entry = this.resolveQualifiedTypeName(ty.name, ty.span, scope);
        this.typeRefs.set(ty, entry.sym);
        for (const ta of ty.typeArgs) {
          this.resolveTypeExpr(ta.type, scope);
        }
        return;
      }
      case 'ProductType':
        for (const f of ty.fields) this.resolveTypeExpr(f, scope);
        return;
      case 'SumType':
        for (const v of ty.variants) this.resolveTypeExpr(v, scope);
        return;
      case 'FunctionType':
        this.resolveAnnotations(ty.annotations, scope);
        for (const p of ty.params) this.resolveTypeExpr(p.type, scope);
        this.resolveTypeExpr(ty.returnType, scope);
        return;
    }
  }

  private resolveQualifiedTypeName(
    parts: readonly string[],
    span: SourceSpan,
    scope: Scope,
  ): SymbolEntry {
    const headEntries = scope.lookup(parts[0], span);
    if (!headEntries || headEntries.length === 0) {
      throw new DeduktDiagnosticError(
        'E3006',
        span,
        `undefined type or constructor '${parts.join('.')}'`,
      );
    }
    let current = headEntries[0];
    for (let i = 1; i < parts.length; i++) {
      const seg = parts[i];
      const allowLocal = scope.isInsideContext(current.sym);
      const members = [
        ...(current.members?.get(seg) ?? []).filter((m) => !m.isLocal || allowLocal),
        ...(current.reexports?.get(seg) ?? []),
      ];
      if (members.length === 0) {
        throw new DeduktDiagnosticError(
          'E3006',
          span,
          `undefined member '${seg}' in '${parts.slice(0, i + 1).join('.')}'`,
        );
      }
      current = members[0];
    }
    return current;
  }
}
