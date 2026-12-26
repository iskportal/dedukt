import { M20_BUILTIN_SIGNATURES, synthM20BuiltinOp } from './sysIoTyping.ts';
import { instantiateGeneric, substituteTypeVars } from './index.ts';
import type { Annotation, BlockExpr, CallArg, CallExpr, ContextDecl, Decl, Effect, Expr, FloatLit, Ident, IfExpr, IntLit, LambdaExpr, MemberAccess, MultiBind, Pattern, SourceSpan, Stmt, TryExpr, TupleExpr, TypeExpr, WhenExpr } from '../ast/index.ts';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import type { ResolvedModule } from './index.ts';
import { sameSymbol, symbolKey, type SymbolEntry, type SymbolId } from './index.ts';
import { BUILTIN_THROWABLE_SUBTYPES, EMPTY_EFFECTS, PRIM_TYPES, T_ANY, T_BOOL, T_CHAR, T_FLOAT32, T_FLOAT64, T_INT64, T_NAT, T_NOTHING, T_STRING, T_THROWABLE, T_UNIT, checkSpawnCaptures, equalType, formatType, intFitsInType, isExactRealOrRational, isNumericType, isRealFloatMixing, isSignedNumericType, isSubtype, makeExprType, parseExactDecimalToRational, type AppType, type ContextFieldType, type ContextRecordType, type ExactRational, type FuncParamType, type FuncType, type PrimTypeName, type SealedSumType, type SpawnCapture, type Type } from './index.ts';
import { assertSpliceExprType, checkKernelQuoteCapture, checkLiftType } from '../notation/index.ts';
import type { MaterializedInjection } from './MaterializedInjection.ts';
import type { TypedModule } from './TypedModule.ts';
import type { TypeEnv } from './TypeEnv.ts';
import type { TypecheckOptions } from './TypecheckOptions.ts';

// ============================================================================
// Core Bidirectional Type Checker
// ============================================================================

export class CoreTypeChecker {
  private readonly resolved: ResolvedModule;
  private readonly profile: 'core' | 'proof';
  private readonly allowCompileTimeInspection: boolean;
  private readonly exprTypes = new Map<Expr, Type>();
  private readonly symbolTypes = new Map<string, Type>();
  private readonly exactLiterals = new Map<FloatLit, ExactRational>();
  private readonly injections = new Map<Expr, MaterializedInjection>();
  private readonly contextTypes = new Map<string, ContextRecordType>();
  private readonly sealedTypes = new Map<string, SealedSumType>();
  private readonly inferringDefs = new Set<string>();
  private pureDepth = 0;

  constructor(resolved: ResolvedModule, options: TypecheckOptions = {}) {
    this.resolved = resolved;
    this.profile = options.profile ?? 'core';
    this.allowCompileTimeInspection = options.allowCompileTimeInspection ?? false;
    if (options.importedModules) {
      for (const imp of options.importedModules) {
        for (const [k, v] of imp.symbolTypes) this.symbolTypes.set(k, v);
        if (imp.contextTypes) {
          for (const [k, v] of imp.contextTypes) this.contextTypes.set(k, v);
        }
        if (imp.sealedTypes) {
          for (const [k, v] of imp.sealedTypes) this.sealedTypes.set(k, v);
        }
      }
    }
  }

  checkModule(): TypedModule {
    const rootEnv: TypeEnv = {
      types: this.symbolTypes,
      returnType: null,
      enclosingContextSym: null,
    };

    // Pass 1: Register ContextDecl, SealedDecl, and annotated DefDecl signatures
    this.registerDeclSignatures(this.resolved.module.decls, rootEnv);
    // Also pre-register annotated top-level script ValBind/MutBind types so DefDecl bodies can reference them
    for (const stmt of this.resolved.module.script) {
      if ((stmt.kind === 'ValBind' || stmt.kind === 'MutBind') && stmt.typeAnn) {
        const sym = this.resolved.declSymbols.get(stmt);
        if (sym) {
          this.symbolTypes.set(symbolKey(sym), this.resolveAstType(stmt.typeAnn));
        }
      }
    }

    // Pass 2: Typecheck declaration bodies
    for (const decl of this.resolved.module.decls) {
      this.checkDecl(decl, rootEnv);
    }

    // Pass 3: Typecheck top-level unnamed context script statements
    for (const stmt of this.resolved.module.script) {
      this.checkStmt(stmt, rootEnv);
    }

    return {
      resolved: this.resolved,
      exprTypes: this.exprTypes,
      symbolTypes: this.symbolTypes,
      exactLiterals: this.exactLiterals,
      injections: this.injections,
      contextTypes: this.contextTypes,
      sealedTypes: this.sealedTypes,
    };
  }

  // --------------------------------------------------------------------------
  // Declaration Signature Registration & Checking
  // --------------------------------------------------------------------------

  private registerDeclSignatures(
    items: readonly (Decl | Stmt)[],
    env: TypeEnv,
  ): void {
    // First register nominal shells for ContextDecl and SealedDecl so mutually
    // recursive field types can resolve to them.
    for (const item of items) {
      if (item.kind === 'ContextDecl') {
        const sym = this.resolved.declSymbols.get(item)!;
        const placeholder: ContextRecordType = {
          kind: 'Context',
          sym,
          name: item.name,
          typeArgs: [],
          fields: [],
        };
        this.contextTypes.set(symbolKey(sym), placeholder);
      } else if (item.kind === 'SealedDecl') {
        const sym = this.resolved.declSymbols.get(item)!;
        const variants = this.resolved.symbols
          .getVariantsOfSealed(sym)
          .map((inj) => inj.variant);
        const sealedTy: SealedSumType = {
          kind: 'Sealed',
          sym,
          name: item.name,
          typeArgs: [],
          variants,
        };
        this.sealedTypes.set(symbolKey(sym), sealedTy);
      }
    }

    // Populate ContextDecl fields and constructor types ([CTX-INST-004])
    for (const item of items) {
      if (item.kind === 'ContextDecl') {
        this.populateContextFields(item, env);
      } else if (item.kind === 'DefDecl' && item.typeAnn !== null) {
        const sym = this.resolved.declSymbols.get(item)!;
        const annTy = this.resolveAstType(item.typeAnn);
        this.symbolTypes.set(symbolKey(sym), annTy);
      }
    }
  }

  private populateContextFields(decl: ContextDecl, parentEnv: TypeEnv): void {
    const sym = this.resolved.declSymbols.get(decl)!;
    const ctxEnv: TypeEnv = {
      types: parentEnv.types,
      returnType: null,
      enclosingContextSym: sym,
    };

    // Recursively register nested ContextDecl/SealedDecl first
    this.registerDeclSignatures(decl.members, ctxEnv);

    const fields: ContextFieldType[] = [];
    for (const member of decl.members) {
      if (member.kind === 'AbstractDecl') {
        const syms = this.resolved.abstractSymbols.get(member) ?? [];
        const colon = member.constraints.find((c) => c.op === ':' && c.types.length === 1);
        const fieldType = colon ? this.resolveAstType(colon.types[0]) : T_ANY;
        for (let i = 0; i < member.names.length; i++) {
          const name = member.names[i];
          if (name === '_') continue;
          const fSym = syms[i];
          if (fSym) {
            this.symbolTypes.set(symbolKey(fSym), fieldType);
          }
          fields.push({
            name,
            type: fieldType,
            isMut: member.isMut,
            isAbstract: true,
            isLocal: member.isLocal,
          });
        }
      } else if (member.kind === 'DefDecl') {
        const mSym = this.resolved.declSymbols.get(member)!;
        const mType =
          member.typeAnn !== null
            ? this.resolveAstType(member.typeAnn)
            : this.symbolTypes.get(symbolKey(mSym)) ?? T_ANY;
        fields.push({
          name: member.name,
          type: mType,
          isMut: member.isMut,
          isAbstract: false,
          isLocal: member.isLocal,
        });
      }
    }

    const fullCtxType: ContextRecordType = {
      kind: 'Context',
      sym,
      name: decl.name,
      typeArgs: [],
      fields,
    };
    this.contextTypes.set(symbolKey(sym), fullCtxType);

    // [CTX-INST-004]: Templates are constructors: (abstractFields) -> C
    const abstractParams: FuncParamType[] = fields
      .filter((f) => f.isAbstract)
      .map((f) => ({ name: f.name, type: f.type }));
    const ctorType: FuncType = {
      kind: 'Func',
      params: abstractParams,
      ret: fullCtxType,
      effects: EMPTY_EFFECTS,
    };
    this.symbolTypes.set(symbolKey(sym), ctorType);
  }

  private checkDecl(decl: Decl, env: TypeEnv): void {
    switch (decl.kind) {
      case 'UsingDecl':
      case 'SealedDecl':
      case 'AbstractDecl':
      case 'NotationDecl':
        return;

      case 'ContextDecl': {
        const sym = this.resolved.declSymbols.get(decl)!;
        const ctxEnv: TypeEnv = {
          types: env.types,
          returnType: null,
          enclosingContextSym: sym,
        };
        for (const m of decl.members) {
          if (
            m.kind === 'ContextDecl' ||
            m.kind === 'SealedDecl' ||
            m.kind === 'DefDecl' ||
            m.kind === 'AbstractDecl' ||
            m.kind === 'UsingDecl' ||
            m.kind === 'NotationDecl'
          ) {
            this.checkDecl(m, ctxEnv);
          } else {
            this.checkStmt(m, ctxEnv);
          }
        }
        // Update non-annotated concrete field types after checking
        this.refreshConcreteFieldTypes(decl);
        return;
      }

      case 'DefDecl': {
        const sym = this.resolved.declSymbols.get(decl)!;
        const key = symbolKey(sym);
        const isPureDecl = decl.annotations.some((a) => a.name === 'pure' || a.name === 'total');
        if (isPureDecl) this.pureDepth++;
        try {
        if (decl.typeAnn !== null) {
          const expected = this.symbolTypes.get(key) ?? this.resolveAstType(decl.typeAnn);
          this.symbolTypes.set(key, expected);

          if (decl.typeAnn.kind === 'FunctionType' && expected.kind === 'Func') {
            // Bind parameter types into environment for function body
            const fnEnv: TypeEnv = {
              types: env.types,
              returnType: expected.ret,
              enclosingContextSym: env.enclosingContextSym,
            };
            for (let i = 0; i < decl.typeAnn.params.length; i++) {
              const pSym = this.resolved.paramSymbols.get(decl.typeAnn.params[i]);
              if (pSym) {
                this.symbolTypes.set(symbolKey(pSym), expected.params[i].type);
              }
            }
            this.checkFunctionBody(decl.init, expected.ret, fnEnv, decl.span);
          } else {
            this.check(env, decl.init, expected);
          }
        } else {
          // Unannotated definition: detect unannotated recursion (E4001)
          this.inferringDefs.add(key);
          try {
            const inferred = this.synth(env, decl.init);
            this.symbolTypes.set(key, inferred);
          } finally {
            this.inferringDefs.delete(key);
          }
        }
        } finally {
          if (isPureDecl) this.pureDepth--;
        }
        return;
      }
    }
  }

  private refreshConcreteFieldTypes(decl: ContextDecl): void {
    const sym = this.resolved.declSymbols.get(decl)!;
    const existing = this.contextTypes.get(symbolKey(sym));
    if (!existing) return;
    const updatedFields = existing.fields.map((f) => {
      if (f.isAbstract) return f;
      const memberDecl = decl.members.find(
        (m) => m.kind === 'DefDecl' && m.name === f.name,
      );
      if (memberDecl && memberDecl.kind === 'DefDecl') {
        const mSym = this.resolved.declSymbols.get(memberDecl);
        const mType = mSym ? this.symbolTypes.get(symbolKey(mSym)) : undefined;
        if (mType) return { ...f, type: mType };
      }
      return f;
    });
    this.contextTypes.set(symbolKey(sym), { ...existing, fields: updatedFields });
  }

  private checkFunctionBody(
    body: Expr,
    expectedRet: Type,
    fnEnv: TypeEnv,
    declSpan: SourceSpan,
  ): void {
    // [EXPR-VIA-003]: Non-Unit function body that ends in UnitLit without
    // returning/throwing on all paths is E4021 (missing return).
    if (
      body.kind === 'BlockExpr' &&
      !equalType(expectedRet, T_UNIT) &&
      !equalType(expectedRet, T_ANY) &&
      body.result.kind === 'UnitLit'
    ) {
      let alwaysTerminates = false;
      for (const stmt of body.stmts) {
        this.checkStmt(stmt, fnEnv);
        if (this.stmtTerminates(stmt)) {
          alwaysTerminates = true;
        }
      }
      if (!alwaysTerminates) {
        throw new DeduktDiagnosticError(
          'E4021',
          declSpan,
          `missing return in function body expecting '${formatType(expectedRet)}'`,
        );
      }
      this.exprTypes.set(body, expectedRet);
      return;
    }
    this.check(fnEnv, body, expectedRet);
  }

  private stmtTerminates(stmt: Stmt): boolean {
    if (stmt.kind === 'ReturnExpr' || stmt.kind === 'ThrowExpr') return true;
    if (stmt.kind === 'ExprStmt') {
      const t = this.exprTypes.get(stmt.expr);
      return t !== undefined && t.kind === 'Prim' && t.name === 'Nothing';
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // Statements
  // --------------------------------------------------------------------------

  private checkStmt(stmt: Stmt, env: TypeEnv): void {
    switch (stmt.kind) {
      case 'ValBind':
      case 'MutBind': {
        const sym = this.resolved.declSymbols.get(stmt);
        let boundType: Type;
        if (stmt.typeAnn) {
          boundType = this.resolveAstType(stmt.typeAnn);
          this.check(env, stmt.init, boundType);
        } else {
          boundType = this.synth(env, stmt.init);
        }
        if (sym) {
          this.symbolTypes.set(symbolKey(sym), boundType);
        }
        return;
      }

      case 'MultiBind': {
        this.checkMultiBind(stmt, env);
        return;
      }

      case 'ReturnExpr': {
        const expectedRet = env.returnType ?? T_UNIT;
        if (stmt.value === null) {
          if (!isSubtype(T_UNIT, expectedRet, this.resolved.symbols, false)) {
            throw new DeduktDiagnosticError(
              'E4002',
              stmt.span,
              `bare 'return;' requires Unit return type, expected '${formatType(expectedRet)}'`,
            );
          }
        } else {
          this.check(env, stmt.value, expectedRet);
        }
        this.exprTypes.set(stmt, T_NOTHING);
        return;
      }

      case 'ThrowExpr': {
        this.check(env, stmt.value, T_THROWABLE);
        this.exprTypes.set(stmt, T_NOTHING);
        return;
      }

      case 'ExprStmt': {
        this.synth(env, stmt.expr);
        return;
      }

      case 'DeclStmt': {
        this.registerDeclSignatures([stmt.decl], env);
        this.checkDecl(stmt.decl, env);
        return;
      }

      case 'AssignStmt': {
        const targetTy = this.synth(env, stmt.target);
        this.check(env, stmt.value, targetTy);
        return;
      }

      case 'WhileStmt': {
        this.check(env, stmt.cond, T_BOOL);
        this.synth(env, stmt.body);
        return;
      }
    }
  }

  /**
   * [DECL-MULTI-001..002]:
   * `x1, ..., xn : T := e;` requires `e` to synthesize a product type
   * `T1 . ... . Tn` of arity exactly `n` (else E4050), with `Ti <: T` (else E4051).
   */
  private checkMultiBind(stmt: MultiBind, env: TypeEnv): void {
    const initType = this.synth(env, stmt.init);
    if (
      initType.kind !== 'Tuple' ||
      initType.elements.length !== stmt.names.length
    ) {
      throw new DeduktDiagnosticError(
        'E4050',
        stmt.span,
        `multi-binding of ${stmt.names.length} names requires a ${stmt.names.length}-element product type, got '${formatType(initType)}'`,
      );
    }

    const declaredCompType = stmt.typeAnn
      ? this.resolveAstType(stmt.typeAnn)
      : null;
    const syms = this.resolved.multiBindSymbols.get(stmt) ?? [];

    for (let i = 0; i < stmt.names.length; i++) {
      const compType = initType.elements[i];
      if (declaredCompType !== null) {
        if (
          !isSubtype(
            compType,
            declaredCompType,
            this.resolved.symbols,
            true,
          )
        ) {
          throw new DeduktDiagnosticError(
            'E4051',
            stmt.span,
            `multi-binding component ${i + 1} ('${stmt.names[i]}') has type '${formatType(compType)}', expected '${formatType(declaredCompType)}'`,
          );
        }
      }
      const sym = syms[i];
      if (sym) {
        this.symbolTypes.set(symbolKey(sym), declaredCompType ?? compType);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Bidirectional Core: check(env, expr, expected) & synth(env, expr)
  // --------------------------------------------------------------------------

  check(env: TypeEnv, expr: Expr, expected: Type): Type {
    // 1. Unsuffixed IntLit checked against a numeric type ([TYPE-LIT-001])
    if (expr.kind === 'IntLit' && expr.suffix === null && expected.kind === 'Prim' && isNumericType(expected)) {
      if (!intFitsInType(expr.value, expected.name)) {
        throw new DeduktDiagnosticError(
          'E1004',
          expr.span,
          `integer literal ${expr.raw} is out of range for '${expected.name}'`,
        );
      }
      this.exprTypes.set(expr, expected);
      return expected;
    }

    // 2. FloatLit checked against Real/Rational ([TYPE-LIT-002] & [NUM-REAL-001]) or Float32/Float64
    if (expr.kind === 'FloatLit') {
      if (isExactRealOrRational(expected)) {
        if (expr.suffix !== null || expr.exactDecimalLexeme === null) {
          throw new DeduktDiagnosticError(
            'E4040',
            expr.span,
            `cannot mix suffixed float literal '${expr.raw}' with exact '${formatType(expected)}'`,
          );
        }
        // [TYPE-LIT-002]: Exact decimal rational without Float64 rounding
        const exact = parseExactDecimalToRational(expr.exactDecimalLexeme);
        this.exactLiterals.set(expr, exact);
        this.exprTypes.set(expr, expected);
        return expected;
      }
      if (
        expr.suffix === null &&
        expected.kind === 'Prim' &&
        (expected.name === 'Float32' || expected.name === 'Float64')
      ) {
        this.exprTypes.set(expr, expected);
        return expected;
      }
    }

    // 3. Negative integer literal `unary-(IntLit)` checked against signed integer type
    if (
      expr.kind === 'CallExpr' &&
      expr.callee.kind === 'Ident' &&
      expr.callee.name === 'unary-' &&
      expr.args.length === 1 &&
      expr.args[0].kind === 'PositionalArg' &&
      expr.args[0].value.kind === 'IntLit' &&
      expr.args[0].value.suffix === null &&
      expected.kind === 'Prim' &&
      isNumericType(expected)
    ) {
      const negVal = -expr.args[0].value.value;
      if (!intFitsInType(negVal, expected.name)) {
        throw new DeduktDiagnosticError(
          'E1004',
          expr.span,
          `integer literal -${expr.args[0].value.raw} is out of range for '${expected.name}'`,
        );
      }
      this.exprTypes.set(expr.args[0].value, expected);
      this.exprTypes.set(expr, expected);
      return expected;
    }

    // 4. TupleExpr checked against TupleType
    if (expr.kind === 'TupleExpr' && expected.kind === 'Tuple') {
      if (expr.isEmptyForm) {
        if (expr.typeArgs.length > 0) {
          const synthTy = this.synth(env, expr);
          return this.assertSubtypeOrInject(expr, synthTy, expected);
        }
        this.exprTypes.set(expr, expected);
        return expected;
      }
      if (expr.elements.length !== expected.elements.length) {
        throw new DeduktDiagnosticError(
          'E4002',
          expr.span,
          `tuple arity mismatch: got ${expr.elements.length}, expected ${expected.elements.length}`,
        );
      }
      for (let i = 0; i < expr.elements.length; i++) {
        this.check(env, expr.elements[i], expected.elements[i]);
      }
      this.exprTypes.set(expr, expected);
      return expected;
    }

    // 5. BlockExpr checked against expected
    if (expr.kind === 'BlockExpr') {
      let terminated = false;
      for (const s of expr.stmts) {
        this.checkStmt(s, env);
        if (this.stmtTerminates(s)) terminated = true;
      }
      if (terminated && expr.result.kind === 'UnitLit') {
        this.exprTypes.set(expr, T_NOTHING);
        return expected;
      }
      this.check(env, expr.result, expected);
      this.exprTypes.set(expr, expected);
      return expected;
    }

    // 6. IfExpr checked against expected
    if (expr.kind === 'IfExpr') {
      this.check(env, expr.cond, T_BOOL);
      this.check(env, expr.thenBranch, expected);
      this.check(env, expr.elseBranch, expected);
      this.exprTypes.set(expr, expected);
      return expected;
    }

    // 7. WhenExpr checked against expected
    if (expr.kind === 'WhenExpr') {
      return this.checkWhenExpr(env, expr, expected);
    }

    // 7b. QuoteExpr checked bidirectionally against Expr<T> ([SYM-QUOT-001], [KERN-QUOTE-002])
    if (expr.kind === 'QuoteExpr' && expected.kind === 'Expr') {
      if (this.profile === 'proof') {
        checkKernelQuoteCapture(expr, this.resolved);
      }
      const nextEnv: TypeEnv = { ...env, quoteDepth: (env.quoteDepth ?? 0) + 1 };
      this.check(nextEnv, expr.inner, expected.inner);
      this.exprTypes.set(expr, expected);
      return expected;
    }

    // 7c. SpliceExpr checked bidirectionally inside a quotation ([SYM-SPLICE-001], O3)
    if (expr.kind === 'SpliceExpr') {
      const depth = env.quoteDepth ?? 0;
      if (depth === 0) {
        throw new DeduktDiagnosticError(
          'E4045',
          expr.span,
          "'splice' is only valid inside a 'quote' expression",
        );
      }
      const outerEnv: TypeEnv = { ...env, quoteDepth: depth - 1 };
      this.check(outerEnv, expr.metaExpr, makeExprType(expected));
      this.exprTypes.set(expr, expected);
      return expected;
    }

    // 8. Fallback: synthesize and check subtyping (with top-level InjectExpr materialization)
    const actual = this.synth(env, expr);
    return this.assertSubtypeOrInject(expr, actual, expected);
  }

  private assertSubtypeOrInject(expr: Expr, actual: Type, expected: Type): Type {
    if (isRealFloatMixing(actual, expected)) {
      throw new DeduktDiagnosticError(
        'E4040',
        expr.span,
        `implicit conversion between '${formatType(actual)}' and '${formatType(expected)}' is forbidden`,
      );
    }

    if (
      (actual.kind === 'Context' || actual.kind === 'Sealed') &&
      expected.kind === 'Sealed'
    ) {
      const inj = this.resolved.symbols.getInjection(actual.sym, expected.sym);
      if (inj !== undefined) {
        // [IND-VAR-003]: Materialize explicit InjectExpr for top-level Vi <: S
        this.injections.set(expr, {
          kind: 'InjectExpr',
          injection: inj,
          variantType: actual,
          parentType: expected,
          expr,
          span: expr.span,
        });
        this.exprTypes.set(expr, expected);
        return expected;
      }
    }

    if (!isSubtype(actual, expected, this.resolved.symbols, true)) {
      throw new DeduktDiagnosticError(
        'E4002',
        expr.span,
        `type mismatch: got '${formatType(actual)}', expected '${formatType(expected)}'`,
      );
    }

    this.exprTypes.set(expr, expected);
    return expected;
  }

  synth(env: TypeEnv, expr: Expr): Type {
    let ty: Type;
    switch (expr.kind) {
      case 'IntLit':
        ty = this.synthIntLit(expr);
        break;
      case 'FloatLit':
        ty = this.synthFloatLit(expr);
        break;
      case 'BoolLit':
        ty = T_BOOL;
        break;
      case 'CharLit':
        ty = T_CHAR;
        break;
      case 'StringLit':
        ty = T_STRING;
        break;
      case 'UnitLit':
        ty = T_UNIT;
        break;
      case 'Ident':
        ty = this.synthIdent(expr);
        break;
      case 'TupleExpr':
        ty = this.synthTupleExpr(env, expr);
        break;
      case 'BlockExpr':
        ty = this.synthBlockExpr(env, expr);
        break;
      case 'IfExpr':
        ty = this.synthIfExpr(env, expr);
        break;
      case 'WhenExpr':
        ty = this.checkWhenExpr(env, expr, null);
        break;
      case 'CallExpr':
        ty = this.synthCallExpr(env, expr);
        break;
      case 'LambdaExpr':
        ty = this.synthLambdaExpr(env, expr);
        break;
      case 'MemberAccess':
        ty = this.synthMemberAccess(env, expr);
        break;
      case 'IndexExpr':
        ty = this.synthIndexExpr(env, expr);
        break;
      case 'ReturnExpr':
        this.checkStmt(expr, env);
        ty = T_NOTHING;
        break;
      case 'ThrowExpr':
        this.checkStmt(expr, env);
        ty = T_NOTHING;
        break;
      case 'TryExpr':
        ty = this.synthTryExpr(env, expr, null);
        break;
      case 'QuoteExpr': {
        if (this.profile === 'proof') {
          checkKernelQuoteCapture(expr, this.resolved);
        }
        const nextEnv: TypeEnv = { ...env, quoteDepth: (env.quoteDepth ?? 0) + 1 };
        const innerTy = this.synth(nextEnv, expr.inner);
        ty = makeExprType(innerTy);
        break;
      }
      case 'SpliceExpr': {
        const depth = env.quoteDepth ?? 0;
        if (depth === 0) {
          throw new DeduktDiagnosticError(
            'E4045',
            expr.span,
            "'splice' is only valid inside a 'quote' expression",
          );
        }
        const outerEnv: TypeEnv = { ...env, quoteDepth: depth - 1 };
        const metaTy = this.synth(outerEnv, expr.metaExpr);
        ty = assertSpliceExprType(metaTy, expr.span);
        break;
      }
      case 'InspectionExpr': {
        if (!this.allowCompileTimeInspection) {
          throw new DeduktDiagnosticError(
            'E4053',
            expr.span,
            "compile-time operator inspection ('op?'/'op??') cannot be used at run time",
          );
        }
        const elemName = expr.level === 'detail' ? 'NotationDetail' : 'NotationInfo';
        const prelude = this.resolved.rootScope.parent;
        const found = prelude?.declared.get(elemName)?.[0];
        ty = {
          kind: 'List',
          element: {
            kind: 'App',
            sym: found?.sym ?? { module: 'dedukt.core', id: 0 },
            name: elemName,
            typeArgs: [],
          },
        };
        break;
      }
    }
    this.exprTypes.set(expr, ty);
    return ty;
  }

  // --------------------------------------------------------------------------
  // Expression Synthesis Rules
  // --------------------------------------------------------------------------

  private synthIntLit(lit: IntLit): Type {
    let target: PrimTypeName = 'Int64';
    if (lit.suffix !== null) {
      switch (lit.suffix) {
        case 'i32': target = 'Int32'; break;
        case 'i64':
        case 'l':
        case 'L': target = 'Int64'; break;
        case 'u32': target = 'UInt32'; break;
        case 'u64':
        case 'uL':
        case 'ul':
        case 'UL':
        case 'Ul': target = 'UInt64'; break;
        case 'n': target = 'Nat'; break;
      }
    }
    if (!intFitsInType(lit.value, target)) {
      throw new DeduktDiagnosticError(
        'E1004',
        lit.span,
        `integer literal ${lit.raw} is out of range for '${target}'`,
      );
    }
    return PRIM_TYPES[target];
  }

  private synthFloatLit(lit: FloatLit): Type {
    if (lit.suffix === 'f32' || lit.suffix === 'f' || lit.suffix === 'F') {
      return T_FLOAT32;
    }
    return T_FLOAT64;
  }

  private synthIdent(id: Ident): Type {
    const entries = this.resolved.identRefs.get(id);
    if (!entries || entries.length === 0) {
      throw new DeduktDiagnosticError('E3006', id.span, `unresolved identifier '${id.name}'`);
    }
    if (entries.length > 1) {
      throw new DeduktDiagnosticError(
        'E4031',
        id.span,
        `ambiguous reference to overloaded function '${id.name}' without call arguments`,
      );
    }
    const entry = entries[0];
    const key = symbolKey(entry.sym);
    if (this.inferringDefs.has(key)) {
      throw new DeduktDiagnosticError(
        'E4001',
        id.span,
        `recursive definition '${id.name}' requires an explicit type annotation`,
      );
    }
    const ty = this.symbolTypes.get(key);
    if (!ty) {
      throw new DeduktDiagnosticError(
        'E4001',
        id.span,
        `cannot determine type of '${id.name}'`,
      );
    }
    return ty;
  }

  private synthTupleExpr(env: TypeEnv, expr: TupleExpr): Type {
    if (expr.isEmptyForm) {
      if (expr.typeArgs.length === 0) {
        throw new DeduktDiagnosticError(
          'E4001',
          expr.span,
          `unannotated empty tuple 'Tuple{,}' requires an expected type or type argument`,
        );
      }
      return {
        kind: 'Tuple',
        elements: expr.typeArgs.map((ta) => this.resolveAstType(ta.type)),
      };
    }
    return {
      kind: 'Tuple',
      elements: expr.elements.map((el) => this.synth(env, el)),
    };
  }

  private synthBlockExpr(env: TypeEnv, block: BlockExpr): Type {
    let terminated = false;
    for (const stmt of block.stmts) {
      this.checkStmt(stmt, env);
      if (this.stmtTerminates(stmt)) terminated = true;
    }
    if (terminated && block.result.kind === 'UnitLit') {
      return T_NOTHING;
    }
    return this.synth(env, block.result);
  }

  private synthIfExpr(env: TypeEnv, expr: IfExpr): Type {
    this.check(env, expr.cond, T_BOOL);
    const thenTy = this.synth(env, expr.thenBranch);
    const elseTy = this.synth(env, expr.elseBranch);
    return this.joinBranchTypes(thenTy, elseTy, expr.span);
  }

  private joinBranchTypes(a: Type, b: Type, span: SourceSpan): Type {
    if (equalType(a, b)) return a;
    if (a.kind === 'Prim' && a.name === 'Nothing') return b;
    if (b.kind === 'Prim' && b.name === 'Nothing') return a;
    if (isRealFloatMixing(a, b)) {
      throw new DeduktDiagnosticError(
        'E4040',
        span,
        `branch types cannot mix '${formatType(a)}' and '${formatType(b)}'`,
      );
    }
    if (isSubtype(a, b, this.resolved.symbols, false)) return b;
    if (isSubtype(b, a, this.resolved.symbols, false)) return a;
    throw new DeduktDiagnosticError(
      'E4002',
      span,
      `incompatible branch types '${formatType(a)}' and '${formatType(b)}'`,
    );
  }

  private synthLambdaExpr(env: TypeEnv, lam: LambdaExpr): Type {
    const params: FuncParamType[] = lam.params.map((p) => {
      const pTy = this.resolveAstType(p.type);
      const pSym = this.resolved.paramSymbols.get(p);
      if (pSym) {
        this.symbolTypes.set(symbolKey(pSym), pTy);
      }
      return { name: p.name, type: pTy };
    });
    const retTy = this.resolveAstType(lam.returnType);
    const fnEnv: TypeEnv = {
      types: env.types,
      returnType: retTy,
      enclosingContextSym: env.enclosingContextSym,
    };
    this.checkFunctionBody(lam.body, retTy, fnEnv, lam.span);
    return { kind: 'Func', params, ret: retTy, effects: EMPTY_EFFECTS };
  }

  // --------------------------------------------------------------------------
  // When Expression & Exhaustiveness ([EXPR-WHEN-001], [TYPE-WHEN-001])
  // --------------------------------------------------------------------------

  private checkWhenExpr(
    env: TypeEnv,
    expr: WhenExpr,
    expected: Type | null,
  ): Type {
    const scrutTy = expr.scrutinee ? this.synth(env, expr.scrutinee) : null;
    let joined: Type | null = expected;

    let hasWildcard = false;
    let coveredTrue = false;
    let coveredFalse = false;
    const coveredVariants = new Set<string>();

    for (const branch of expr.branches) {
      const unguarded = branch.guard === null;
      if (branch.isElse && unguarded) {
        hasWildcard = true;
      }

      for (const pat of branch.patterns) {
        if (scrutTy === null) {
          // Subjectless when: each non-else pattern must be a Bool expression
          if (!branch.isElse) {
            if (pat.kind === 'ExprPat') {
              this.check(env, pat.expr, T_BOOL);
            } else if (pat.kind === 'LitPat') {
              this.check(env, pat.literal, T_BOOL);
            } else if (pat.kind === 'BinderOrConstPat') {
              // Treated as boolean condition identifier if bound in scope
            }
          }
          continue;
        }

        const cov = this.checkPattern(env, pat, scrutTy);
        if (unguarded) {
          if (cov.isCatchAll) hasWildcard = true;
          if (cov.boolVal === true) coveredTrue = true;
          if (cov.boolVal === false) coveredFalse = true;
          if (cov.variantSym) coveredVariants.add(symbolKey(cov.variantSym));
        }
      }

      if (branch.guard) {
        this.check(env, branch.guard, T_BOOL);
      }

      if (expected !== null) {
        this.check(env, branch.body, expected);
      } else {
        const bTy = this.synth(env, branch.body);
        joined = joined === null ? bTy : this.joinBranchTypes(joined, bTy, branch.span);
      }
    }

    const resultTy = joined ?? T_UNIT;

    // [EXPR-WHEN-001]: Non-Unit `when` MUST be provably exhaustive (E4020)
    if (!equalType(resultTy, T_UNIT) && !hasWildcard) {
      let exhaustive = false;
      if (scrutTy && scrutTy.kind === 'Prim' && scrutTy.name === 'Bool') {
        exhaustive = coveredTrue && coveredFalse;
      } else if (scrutTy && scrutTy.kind === 'Sealed') {
        exhaustive = scrutTy.variants.every((v) => coveredVariants.has(symbolKey(v)));
      }
      if (!exhaustive) {
        throw new DeduktDiagnosticError(
          'E4020',
          expr.span,
          `non-exhaustive 'when' expression`,
        );
      }
    }

    this.exprTypes.set(expr, resultTy);
    return resultTy;
  }

  private checkPattern(
    env: TypeEnv,
    pat: Pattern,
    scrutTy: Type,
  ): { isCatchAll?: boolean; boolVal?: boolean; variantSym?: SymbolId } {
    switch (pat.kind) {
      case 'WildPat':
        return { isCatchAll: true };

      case 'LitPat':
        this.check(env, pat.literal, scrutTy);
        if (pat.literal.kind === 'BoolLit') {
          return { boolVal: pat.literal.value };
        }
        return {};

      case 'TypeTestPat': {
        const targetTy = this.resolveAstType(pat.target);
        if (
          scrutTy.kind === 'Sealed' &&
          (targetTy.kind === 'Context' || targetTy.kind === 'Sealed') &&
          this.resolved.symbols.getInjection(targetTy.sym, scrutTy.sym)
        ) {
          return { variantSym: targetTy.sym };
        }
        return {};
      }

      case 'RangePat': {
        // [PAT-RANGE-001]: `in e` requires a `contains` member on e's type
        const collTy = this.synth(env, pat.collection);
        if (
          collTy.kind !== 'Context' ||
          !collTy.fields.some((f) => f.name === 'contains' && !f.isLocal)
        ) {
          throw new DeduktDiagnosticError(
            'E4030',
            pat.span,
            `range pattern requires a 'contains' member on '${formatType(collTy)}'`,
          );
        }
        return {};
      }

      case 'ExprPat':
        this.check(env, pat.expr, scrutTy);
        return {};

      case 'BinderOrConstPat': {
        const ctorSym = this.resolved.patternCtors.get(pat);
        if (ctorSym) {
          return { variantSym: ctorSym };
        }
        const binderSym = this.resolved.patternBinders.get(pat);
        if (binderSym) {
          this.symbolTypes.set(symbolKey(binderSym), scrutTy);
        }
        return { isCatchAll: true };
      }

      case 'DestructPat': {
        const ctorSym = this.resolved.patternCtors.get(pat);
        if (!ctorSym) return {};
        const ctxTy = this.contextTypes.get(symbolKey(ctorSym));
        if (ctxTy) {
          const absFields = ctxTy.fields.filter((f) => f.isAbstract);
          for (let i = 0; i < pat.subpats.length && i < absFields.length; i++) {
            this.checkPattern(env, pat.subpats[i], absFields[i].type);
          }
        }
        return { variantSym: ctorSym };
      }
    }
  }

  // --------------------------------------------------------------------------
  // Calls, Built-in Operators, Template Construction, Overloads & UFCS
  // --------------------------------------------------------------------------

  private synthCallExpr(env: TypeEnv, call: CallExpr): Type {
    // 1. Built-in Core operators from M2 (Ch. 19.4)
    if (call.callee.kind === 'Ident') {
      const refs = this.resolved.identRefs.get(call.callee);
      if (refs && refs.length === 1 && refs[0].kind === 'BuiltinOp') {
        return this.synthBuiltinOp(env, call.callee.name, call);
      }

      // 1b. Callable BuiltinType error constructors (e.g. `RuntimeError{"boom"}`, `CancellationError{}`)
      if (
        refs &&
        refs.length === 1 &&
        refs[0].kind === 'BuiltinType' &&
        refs[0].isCallable &&
        BUILTIN_THROWABLE_SUBTYPES.has(refs[0].name)
      ) {
        if (call.args.length > 1) {
          throw new DeduktDiagnosticError(
            'E4030',
            call.span,
            `'${refs[0].name}' expects 0 or 1 message argument, got ${call.args.length}`,
          );
        }
        if (call.args.length === 1) {
          this.check(env, call.args[0].value, T_STRING);
        }
        return { kind: 'App', sym: refs[0].sym, name: refs[0].name, typeArgs: [] };
      }

      // 2. Context template construction `Point{x := 1, y := 2}` ([CTX-INST-003..004])
      if (refs && refs.length === 1 && refs[0].kind === 'Context') {
        return this.synthContextConstruction(env, refs[0].sym, call);
      }

      // 3. Overloaded functions in lexical/imported scope ([OVL-RES-003..005])
      if (refs && refs.length > 1) {
        return this.resolveOverloadedCall(env, refs, call.args, call.span);
      }
    }

    // 4. UFCS method call `receiver.method{args}` (Ch. 17)
    if (call.callee.kind === 'MemberAccess') {
      return this.synthMemberCall(env, call.callee, call);
    }

    // 5. General function call `f{args}` / `f<T1, T2>{args}`
    let calleeTy = this.synth(env, call.callee);
    if (calleeTy.kind !== 'Func') {
      throw new DeduktDiagnosticError(
        'E4002',
        call.span,
        `cannot call non-function type '${formatType(calleeTy)}'`,
      );
    }

    // Generic call-site instantiation (explicit type args or principal inference)
    if (call.callee.kind === 'Ident') {
      const refs = this.resolved.identRefs.get(call.callee);
      if (refs && refs.length === 1) {
        const entry = this.resolved.symbols.get(refs[0].sym);
        const declNode = entry?.declNode;
        if (
          declNode &&
          (declNode.kind === 'DefDecl' || declNode.kind === 'AbstractDecl') &&
          declNode.genericParams.length > 0
        ) {
          const tpNames = declNode.genericParams.flatMap((gp) => gp.names);
          const explicitTypeArgs = new Map<string, Type>();
          if (call.typeArgs.length > 0) {
            if (call.typeArgs.length !== tpNames.length) {
              throw new DeduktDiagnosticError(
                'E4030',
                call.span,
                `'${entry!.name}' expects ${tpNames.length} type argument(s), got ${call.typeArgs.length}`,
              );
            }
            for (let i = 0; i < tpNames.length; i++) {
              explicitTypeArgs.set(tpNames[i], this.resolveAstType(call.typeArgs[i].type));
            }
          }
          if (explicitTypeArgs.size === tpNames.length) {
            calleeTy = substituteTypeVars(calleeTy, explicitTypeArgs) as FuncType;
          } else {
            const genArgs = call.args.map((a) => ({
              synthesizedType: this.synth(env, a.value),
              span: a.span,
            }));
            const inst = instantiateGeneric(
              {
                name: entry!.name,
                typeParams: tpNames.map((name) => ({ name, variance: 'Invariant' })),
                params: calleeTy.params.map((p) => ({ name: p.name ?? undefined, type: p.type })),
                returnType: calleeTy.ret,
              },
              genArgs,
              {
                symbols: this.resolved.symbols,
                span: call.span,
                explicitTypeArgs: explicitTypeArgs.size > 0 ? explicitTypeArgs : undefined,
              },
            );
            calleeTy = substituteTypeVars(calleeTy, inst.typeSolutions) as FuncType;
          }
        }
      }
    }

    return this.checkFuncCallArgs(env, calleeTy, call.args, call.span);
  }

  private synthBuiltinOp(env: TypeEnv, op: string, call: CallExpr): Type {
    const args = call.args.map((a) => a.value);

    if (op === 'println') {
      for (const a of args) this.synth(env, a);
      return T_UNIT;
    }

    if (op in M20_BUILTIN_SIGNATURES) {
      const m20ArgTypes = args.map((a) => this.synth(env, a));
      const m20Ret = synthM20BuiltinOp(op, call, m20ArgTypes, this.profile === 'proof' || this.pureDepth > 0);
      if (m20Ret !== null) return m20Ret;
    }

    if (op === 'checkCancelled') {
      if (args.length !== 0) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'checkCancelled' expects 0 arguments, got ${args.length}`,
        );
      }
      return T_UNIT;
    }

    if (op === 'taskScope') {
      if (args.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'taskScope' expects exactly 1 body function argument, got ${args.length}`,
        );
      }
      const bodyTy = this.synth(env, args[0]);
      if (bodyTy.kind !== 'Func' || bodyTy.params.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'taskScope' expects a function '(s : TaskScope) -> T', got '${formatType(bodyTy)}'`,
        );
      }
      const p0 = bodyTy.params[0].type;
      if (!(p0.kind === 'App' && p0.name === 'TaskScope')) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'taskScope' body parameter must have type 'TaskScope', got '${formatType(p0)}'`,
        );
      }
      if (call.typeArgs.length === 1) {
        const retExpected = this.resolveAstType(call.typeArgs[0].type);
        if (!isSubtype(bodyTy.ret, retExpected, this.resolved.symbols)) {
          throw new DeduktDiagnosticError(
            'E4030',
            call.span,
            `'taskScope' body returns '${formatType(bodyTy.ret)}', expected '${formatType(retExpected)}'`,
          );
        }
        return retExpected;
      }
      return bodyTy.ret;
    }

    if (op === 'atomic') {
      if (args.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'atomic' expects 1 initial value argument, got ${args.length}`,
        );
      }
      const elemTy =
        call.typeArgs.length === 1
          ? (this.check(env, args[0], this.resolveAstType(call.typeArgs[0].type)),
            this.resolveAstType(call.typeArgs[0].type))
          : this.synth(env, args[0]);
      return this.makeBuiltinAppType('Atomic', [elemTy]);
    }

    if (op === 'mutex') {
      if (args.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'mutex' expects 1 initial value argument, got ${args.length}`,
        );
      }
      const elemTy =
        call.typeArgs.length === 1
          ? (this.check(env, args[0], this.resolveAstType(call.typeArgs[0].type)),
            this.resolveAstType(call.typeArgs[0].type))
          : this.synth(env, args[0]);
      return this.makeBuiltinAppType('Mutex', [elemTy]);
    }

    if (op === 'channel') {
      if (call.typeArgs.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'channel' requires 1 element type argument, e.g. channel<Int64>{8n}`,
        );
      }
      if (args.length > 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'channel' expects 0 (unbounded) or 1 (capacity) argument, got ${args.length}`,
        );
      }
      if (args.length === 1) {
        const capTy = this.synth(env, args[0]);
        if (
          !(
            capTy.kind === 'Prim' &&
            (capTy.name === 'Nat' || capTy.name === 'Int64' || capTy.name === 'Int' || capTy.name === 'Int32')
          )
        ) {
          throw new DeduktDiagnosticError(
            'E4030',
            args[0].span,
            `'channel' capacity must be a Nat or Int, got '${formatType(capTy)}'`,
          );
        }
      }
      const elemTy = this.resolveAstType(call.typeArgs[0].type);
      return this.makeBuiltinAppType('Channel', [elemTy]);
    }

    if (op === 'Some') {
      if (args.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'Some' expects 1 argument, got ${args.length}`,
        );
      }
      const innerTy =
        call.typeArgs.length === 1
          ? (this.check(env, args[0], this.resolveAstType(call.typeArgs[0].type)),
            this.resolveAstType(call.typeArgs[0].type))
          : this.synth(env, args[0]);
      return this.makeBuiltinAppType('Option', [innerTy]);
    }

    if (op === 'None') {
      if (args.length !== 0) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'None' expects 0 arguments, got ${args.length}`,
        );
      }
      const innerTy =
        call.typeArgs.length === 1
          ? this.resolveAstType(call.typeArgs[0].type)
          : T_NOTHING;
      return this.makeBuiltinAppType('Option', [innerTy]);
    }

    if (op === 'lift') {
      if (args.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4002',
          call.span,
          `'lift' expects exactly 1 argument, got ${args.length}`,
        );
      }
      if (call.typeArgs.length > 1) {
        throw new DeduktDiagnosticError(
          'E4001',
          call.span,
          `'lift' expects at most 1 type argument`,
        );
      }
      if (call.typeArgs.length === 1) {
        const targetTy = this.resolveAstType(call.typeArgs[0].type);
        this.check(env, args[0], targetTy);
        return checkLiftType(targetTy, call.span);
      }
      const argTy = this.synth(env, args[0]);
      return checkLiftType(argTy, call.span);
    }

    if (op === '!') {
      this.check(env, args[0], T_BOOL);
      return T_BOOL;
    }

    if (op === 'unary-') {
      const t = this.synth(env, args[0]);
      if (!isSignedNumericType(t)) {
        throw new DeduktDiagnosticError(
          'E4002',
          call.span,
          `unary '-' requires a signed numeric operand, got '${formatType(t)}'`,
        );
      }
      return t;
    }

    const lhs = args[0];
    const rhs = args[1];
    const lhsTy = this.synth(env, lhs);

    // Bidirectional numeric operand typing: if rhs is an unsuffixed literal, check against lhsTy
    const rhsIsUnsuffixedLit =
      (rhs.kind === 'IntLit' && rhs.suffix === null) ||
      (rhs.kind === 'FloatLit' && rhs.suffix === null);
    const lhsIsUnsuffixedLit =
      (lhs.kind === 'IntLit' && lhs.suffix === null) ||
      (lhs.kind === 'FloatLit' && lhs.suffix === null);

    let opTy: Type;
    if (!lhsIsUnsuffixedLit && rhsIsUnsuffixedLit && isNumericType(lhsTy)) {
      this.check(env, rhs, lhsTy);
      opTy = lhsTy;
    } else if (lhsIsUnsuffixedLit && !rhsIsUnsuffixedLit) {
      const rhsTy = this.synth(env, rhs);
      if (isNumericType(rhsTy)) {
        this.check(env, lhs, rhsTy);
        opTy = rhsTy;
      } else {
        opTy = this.checkSameOperandTypes(lhsTy, rhsTy, call.span);
      }
    } else {
      const rhsTy = this.synth(env, rhs);
      opTy = this.checkSameOperandTypes(lhsTy, rhsTy, call.span);
    }

    // Arithmetic: *, /, %, +, -
    if (op === '*' || op === '/' || op === '%' || op === '+' || op === '-') {
      if (!isNumericType(opTy)) {
        throw new DeduktDiagnosticError(
          'E4002',
          call.span,
          `operator '${op}' requires numeric operands, got '${formatType(opTy)}'`,
        );
      }
      return opTy;
    }

    // Ordered comparisons: <, <=, >, >=
    if (op === '<' || op === '<=' || op === '>' || op === '>=') {
      if (opTy.kind === 'Prim' && opTy.name === 'Real') {
        throw new DeduktDiagnosticError(
          'E4042',
          call.span,
          `exact comparison '${op}' on Real is undecidable ([NUM-REAL-003])`,
        );
      }
      if (!isNumericType(opTy)) {
        throw new DeduktDiagnosticError(
          'E4002',
          call.span,
          `comparison '${op}' requires ordered numeric operands, got '${formatType(opTy)}'`,
        );
      }
      return T_BOOL;
    }

    // Equality: ==, !=
    if (op === '==' || op === '!=') {
      if (opTy.kind === 'Prim' && opTy.name === 'Real') {
        throw new DeduktDiagnosticError(
          'E4042',
          call.span,
          `exact equality '${op}' on Real is undecidable ([NUM-REAL-003])`,
        );
      }
      return T_BOOL;
    }

    throw new DeduktDiagnosticError('E5005', call.span, `unknown Core operator '${op}'`);
  }

  private checkSameOperandTypes(lhsTy: Type, rhsTy: Type, span: SourceSpan): Type {
    if (equalType(lhsTy, rhsTy)) return lhsTy;
    if (isRealFloatMixing(lhsTy, rhsTy)) {
      throw new DeduktDiagnosticError(
        'E4040',
        span,
        `cannot mix '${formatType(lhsTy)}' and '${formatType(rhsTy)}'`,
      );
    }
    throw new DeduktDiagnosticError(
      'E4002',
      span,
      `operator operand type mismatch: '${formatType(lhsTy)}' vs '${formatType(rhsTy)}'`,
    );
  }

  /** [CTX-INST-003]: Check all required abstract fields; reject missing/unknown fields (E3011). */
  private synthContextConstruction(
    env: TypeEnv,
    ctxSym: SymbolId,
    call: CallExpr,
  ): ContextRecordType {
    const ctxTy = this.contextTypes.get(symbolKey(ctxSym));
    if (!ctxTy) {
      throw new DeduktDiagnosticError('E4001', call.span, `unknown context template`);
    }
    const abstractFields = ctxTy.fields.filter((f) => f.isAbstract);
    const supplied = new Map<string, Expr>();
    let posIdx = 0;

    for (const arg of call.args) {
      if (arg.kind === 'PositionalArg') {
        if (posIdx >= abstractFields.length) {
          throw new DeduktDiagnosticError(
            'E3011',
            arg.span,
            `too many arguments constructing '${ctxTy.name}' (expected ${abstractFields.length})`,
          );
        }
        const field = abstractFields[posIdx++];
        if (supplied.has(field.name)) {
          throw new DeduktDiagnosticError(
            'E3011',
            arg.span,
            `duplicate field '${field.name}' constructing '${ctxTy.name}'`,
          );
        }
        supplied.set(field.name, arg.value);
      } else {
        const field = abstractFields.find((f) => f.name === arg.name);
        if (!field) {
          throw new DeduktDiagnosticError(
            'E3011',
            arg.span,
            `unknown abstract member '${arg.name}' on '${ctxTy.name}'`,
          );
        }
        if (supplied.has(field.name)) {
          throw new DeduktDiagnosticError(
            'E3011',
            arg.span,
            `duplicate field '${field.name}' constructing '${ctxTy.name}'`,
          );
        }
        supplied.set(field.name, arg.value);
      }
    }

    for (const field of abstractFields) {
      const val = supplied.get(field.name);
      if (!val) {
        throw new DeduktDiagnosticError(
          'E3011',
          call.span,
          `missing required abstract member '${field.name}' constructing '${ctxTy.name}'`,
        );
      }
      this.check(env, val, field.type);
    }

    return ctxTy;
  }

  private synthMemberAccess(env: TypeEnv, mem: MemberAccess): Type {
    const cands = this.resolved.memberCandidates.get(mem);
    if (cands && cands.tier1Direct.length === 1) {
      const entry = cands.tier1Direct[0];
      const ty = this.symbolTypes.get(symbolKey(entry.sym));
      if (ty) return ty;
    }

    const recvTy = this.synth(env, mem.receiver);
    if (recvTy.kind === 'Context') {
      const allowLocal =
        env.enclosingContextSym !== null &&
        sameSymbol(env.enclosingContextSym, recvTy.sym);
      const field = recvTy.fields.find(
        (f) => f.name === mem.member && (!f.isLocal || allowLocal),
      );
      if (field) return field.type;
      throw new DeduktDiagnosticError(
        'E3011',
        mem.span,
        `unknown member '${mem.member}' on '${recvTy.name}'`,
      );
    }

    if (
      (recvTy.kind === 'Prim' && recvTy.name === 'Throwable') ||
      (recvTy.kind === 'App' && BUILTIN_THROWABLE_SUBTYPES.has(recvTy.name))
    ) {
      if (mem.member === 'message') return T_STRING;
      if (mem.member === 'suppressedCount') return T_INT64;
    }

    throw new DeduktDiagnosticError(
      'E3011',
      mem.span,
      `cannot access member '${mem.member}' on '${formatType(recvTy)}'`,
    );
  }

  private synthMemberCall(
    env: TypeEnv,
    mem: MemberAccess,
    call: CallExpr,
  ): Type {
    const cands = this.resolved.memberCandidates.get(mem);

    // Tier 1a: Static Context member call (e.g. `Math.abs{x}`)
    if (cands && cands.tier1Direct.length > 0) {
      if (cands.tier1Direct.length === 1) {
        const entry = cands.tier1Direct[0];
        if (entry.kind === 'Context') {
          return this.synthContextConstruction(env, entry.sym, call);
        }
        const fnTy = this.symbolTypes.get(symbolKey(entry.sym));
        if (fnTy && fnTy.kind === 'Func') {
          return this.checkFuncCallArgs(env, fnTy, call.args, call.span);
        }
      } else {
        return this.resolveOverloadedCall(env, cands.tier1Direct, call.args, call.span);
      }
    }

    // Tier 1b: Instance member on receiver's ContextType
    const recvTy = this.synth(env, mem.receiver);
    if (recvTy.kind === 'Context') {
      const allowLocal =
        env.enclosingContextSym !== null &&
        sameSymbol(env.enclosingContextSym, recvTy.sym);
      const field = recvTy.fields.find(
        (f) => f.name === mem.member && (!f.isLocal || allowLocal),
      );
      if (field && field.type.kind === 'Func') {
        return this.checkFuncCallArgs(env, field.type, call.args, call.span);
      }
    }

    // Tier 1c: Built-in structured concurrency, Option, and Throwable methods (Ch. 32)
    if (recvTy.kind === 'App') {
      const builtInRet = this.trySynthBuiltinAppMethodCall(env, recvTy, mem, call);
      if (builtInRet !== null) return builtInRet;
    }
    if (recvTy.kind === 'Prim' && recvTy.name === 'Throwable') {
      if (mem.member === 'message' && call.args.length === 0) return T_STRING;
      if (mem.member === 'suppressedCount' && call.args.length === 0) return T_INT64;
    }

    // Tier 2 (lexical extensions) then Tier 3 (imported extensions) per [OVL-RES-001]
    const ufcsArgs: CallArg[] = [
      { kind: 'PositionalArg', value: mem.receiver, span: mem.receiver.span },
      ...call.args,
    ];
    if (cands && cands.tier2Lexical.length > 0) {
      const t2 = this.tryResolveTier(env, cands.tier2Lexical, ufcsArgs, call.span);
      if (t2 !== null) return t2;
    }
    if (cands && cands.tier3Imported.length > 0) {
      const t3 = this.tryResolveTier(env, cands.tier3Imported, ufcsArgs, call.span);
      if (t3 !== null) return t3;
    }

    throw new DeduktDiagnosticError(
      'E4030',
      call.span,
      `no applicable member or extension '${mem.member}' for receiver of type '${formatType(recvTy)}'`,
    );
  }

  private tryResolveTier(
    env: TypeEnv,
    candidates: readonly SymbolEntry[],
    args: readonly CallArg[],
    span: SourceSpan,
  ): Type | null {
    const applicable: { entry: SymbolEntry; fnTy: FuncType }[] = [];
    for (const entry of candidates) {
      const fnTy = this.symbolTypes.get(symbolKey(entry.sym));
      if (!fnTy || fnTy.kind !== 'Func') continue;
      if (this.isApplicable(env, fnTy, args)) {
        applicable.push({ entry, fnTy });
      }
    }
    if (applicable.length === 0) return null;
    if (applicable.length === 1) {
      return this.checkFuncCallArgs(env, applicable[0].fnTy, args, span);
    }
    // [OVL-RES-004]: Find unique most-specific candidate
    const msc = this.findMostSpecific(applicable);
    if (!msc) {
      throw new DeduktDiagnosticError(
        'E4031',
        span,
        `ambiguous overload call`,
      );
    }
    return this.checkFuncCallArgs(env, msc.fnTy, args, span);
  }

  private resolveOverloadedCall(
    env: TypeEnv,
    candidates: readonly SymbolEntry[],
    args: readonly CallArg[],
    span: SourceSpan,
  ): Type {
    const result = this.tryResolveTier(env, candidates, args, span);
    if (result === null) {
      throw new DeduktDiagnosticError(
        'E4030',
        span,
        `no applicable overload for call`,
      );
    }
    return result;
  }

  private isApplicable(
    env: TypeEnv,
    fnTy: FuncType,
    args: readonly CallArg[],
  ): boolean {
    if (args.length !== fnTy.params.length) return false;
    const mapped = this.mapCallArgs(fnTy, args);
    if (!mapped) return false;
    for (let i = 0; i < fnTy.params.length; i++) {
      try {
        this.check(env, mapped[i], fnTy.params[i].type);
      } catch {
        return false;
      }
    }
    return true;
  }

  private findMostSpecific(
    applicable: readonly { entry: SymbolEntry; fnTy: FuncType }[],
  ): { entry: SymbolEntry; fnTy: FuncType } | null {
    const isMoreSpecific = (a: FuncType, b: FuncType): boolean => {
      let strictlyBetter = false;
      for (let i = 0; i < a.params.length; i++) {
        if (!isSubtype(a.params[i].type, b.params[i].type, this.resolved.symbols, true)) {
          return false;
        }
        if (!equalType(a.params[i].type, b.params[i].type)) {
          strictlyBetter = true;
        }
      }
      return strictlyBetter;
    };

    const winners = applicable.filter((cand) =>
      applicable.every(
        (other) => other === cand || isMoreSpecific(cand.fnTy, other.fnTy),
      ),
    );
    return winners.length === 1 ? winners[0] : null;
  }

  private mapCallArgs(fnTy: FuncType, args: readonly CallArg[]): Expr[] | null {
    if (args.length !== fnTy.params.length) return null;
    const ordered: (Expr | undefined)[] = new Array(fnTy.params.length);
    let posIdx = 0;
    for (const arg of args) {
      if (arg.kind === 'PositionalArg') {
        while (posIdx < ordered.length && ordered[posIdx] !== undefined) posIdx++;
        if (posIdx >= ordered.length) return null;
        ordered[posIdx++] = arg.value;
      } else {
        const idx = fnTy.params.findIndex((p) => p.name === arg.name);
        if (idx < 0 || ordered[idx] !== undefined) return null;
        ordered[idx] = arg.value;
      }
    }
    if (ordered.some((x) => x === undefined)) return null;
    return ordered as Expr[];
  }

  private checkFuncCallArgs(
    env: TypeEnv,
    fnTy: FuncType,
    args: readonly CallArg[],
    span: SourceSpan,
  ): Type {
    const mapped = this.mapCallArgs(fnTy, args);
    if (!mapped) {
      throw new DeduktDiagnosticError(
        'E4030',
        span,
        `argument count or named labels do not match function '${formatType(fnTy)}'`,
      );
    }
    for (let i = 0; i < fnTy.params.length; i++) {
      this.check(env, mapped[i], fnTy.params[i].type);
    }
    return fnTy.ret;
  }

  private synthIndexExpr(env: TypeEnv, expr: { receiver: Expr; indices: Expr[]; span: SourceSpan }): Type {
    const recvTy = this.synth(env, expr.receiver);
    if (recvTy.kind === 'List' && expr.indices.length === 1) {
      this.check(env, expr.indices[0], T_INT64);
      return recvTy.element;
    }
    throw new DeduktDiagnosticError(
      'E4030',
      expr.span,
      `cannot index type '${formatType(recvTy)}'`,
    );
  }

  // --------------------------------------------------------------------------
  // AST TypeExpr -> Semantic Type Conversion
  // --------------------------------------------------------------------------

  private resolveAstType(ty: TypeExpr): Type {
    switch (ty.kind) {
      case 'UnitType':
        return T_UNIT;

      case 'ProductType':
        return {
          kind: 'Tuple',
          elements: ty.fields.map((f) => this.resolveAstType(f)),
        };

      case 'SumType':
        return {
          kind: 'Tuple',
          elements: ty.variants.map((v) => this.resolveAstType(v)),
        };

      case 'FunctionType': {
        const isZeroParam =
          ty.params.length === 1 &&
          ty.params[0].name === null &&
          ty.params[0].type.kind === 'UnitType';
        return {
          kind: 'Func',
          params: isZeroParam
            ? []
            : ty.params.map((p) => ({
                name: p.name,
                type: this.resolveAstType(p.type),
              })),
          ret: this.resolveAstType(ty.returnType),
          effects: this.extractEffectsFromAnnotations(ty.annotations),
        };
      }

      case 'NamedType': {
        const sym = this.resolved.typeRefs.get(ty);
        if (!sym) {
          throw new DeduktDiagnosticError(
            'E4001',
            ty.span,
            `unresolved type '${ty.name.join('.')}'`,
          );
        }
        const entry = this.resolved.symbols.get(sym);
        if (!entry) {
          throw new DeduktDiagnosticError(
            'E4001',
            ty.span,
            `unknown type symbol '${ty.name.join('.')}'`,
          );
        }

        if (entry.kind === 'BuiltinType') {
          if (entry.name in PRIM_TYPES) {
            return PRIM_TYPES[entry.name as PrimTypeName];
          }
          if (entry.name === 'List') {
            if (ty.typeArgs.length !== 1) {
              throw new DeduktDiagnosticError(
                'E4001',
                ty.span,
                `'List' expects exactly 1 type argument`,
              );
            }
            return {
              kind: 'List',
              element: this.resolveAstType(ty.typeArgs[0].type),
            };
          }
          if (entry.name === 'Expr') {
            if (ty.typeArgs.length !== 1) {
              throw new DeduktDiagnosticError(
                'E4001',
                ty.span,
                `'Expr' expects exactly 1 type argument`,
              );
            }
            return makeExprType(this.resolveAstType(ty.typeArgs[0].type));
          }
          if (entry.name === 'Tuple') {
            return {
              kind: 'Tuple',
              elements: ty.typeArgs.map((ta) => this.resolveAstType(ta.type)),
            };
          }
          return {
            kind: 'App',
            sym,
            name: entry.name,
            typeArgs: ty.typeArgs.map((ta) => this.resolveAstType(ta.type)),
          };
        }

        if (entry.kind === 'Context') {
          const base = this.contextTypes.get(symbolKey(sym));
          if (base) {
            return ty.typeArgs.length === 0
              ? base
              : {
                  ...base,
                  typeArgs: ty.typeArgs.map((ta) => this.resolveAstType(ta.type)),
                };
          }
        }

        if (entry.kind === 'Sealed') {
          const base = this.sealedTypes.get(symbolKey(sym));
          if (base) {
            return ty.typeArgs.length === 0
              ? base
              : {
                  ...base,
                  typeArgs: ty.typeArgs.map((ta) => this.resolveAstType(ta.type)),
                };
          }
        }

        if (entry.kind === 'TypeParam') {
          return { kind: 'TypeVar', sym, name: entry.name };
        }

        return {
          kind: 'App',
          sym,
          name: entry.name,
          typeArgs: ty.typeArgs.map((ta) => this.resolveAstType(ta.type)),
        };
      }
    }
  }

  private extractEffectsFromAnnotations(anns: readonly Annotation[]): ReadonlySet<Effect> {
    if (anns.length === 0) return EMPTY_EFFECTS;
    const set = new Set<Effect>();
    for (const a of anns) {
      if (a.name === 'pure' || a.name === 'total') {
        return EMPTY_EFFECTS;
      }
      if (a.name === 'side') set.add('Side');
      if (a.name === 'div') set.add('Div');
      if (a.name === 'exn') set.add('Exn');
      if (a.name === 'ffi') set.add('Ffi');
    }
    return set;
  }

  // --------------------------------------------------------------------------
  // Try / Catch / Finally Typing ([RUN-EXN-001..002], [CONC-CAN-001])
  // --------------------------------------------------------------------------

  private synthTryExpr(env: TypeEnv, expr: TryExpr, expected: Type | null): Type {
    let resultTy: Type | null = expected;
    if (expected !== null) {
      this.check(env, expr.body, expected);
    } else {
      resultTy = this.synth(env, expr.body);
    }

    for (const c of expr.catches) {
      const errTy = this.resolveAstType(c.errorType);
      if (!isSubtype(errTy, T_THROWABLE, this.resolved.symbols)) {
        throw new DeduktDiagnosticError(
          'E4002',
          c.span,
          `catch type '${formatType(errTy)}' must be a subtype of Throwable`,
        );
      }
      const binderSym = this.resolved.catchBinderSymbols.get(c);
      if (binderSym) {
        this.symbolTypes.set(symbolKey(binderSym), errTy);
      }
      if (expected !== null) {
        this.check(env, c.body, expected);
      } else {
        const cTy = this.synth(env, c.body);
        resultTy = resultTy === null ? cTy : this.joinBranchTypes(resultTy, cTy, c.span);
      }
    }

    if (expr.finallyBlock) {
      this.synth(env, expr.finallyBlock);
    }

    const finalTy = resultTy ?? T_UNIT;
    this.exprTypes.set(expr, finalTy);
    return finalTy;
  }

  // --------------------------------------------------------------------------
  // Ch. 32 Concurrency Built-in Method Typing & Static [CONC-SAFE-001] Checks
  // --------------------------------------------------------------------------

  private makeBuiltinAppType(name: string, typeArgs: readonly Type[]): AppType {
    const entries = this.resolved.rootScope.lookup(name, { line: 0, col: 0, endLine: 0, endCol: 0 });
    const sym: SymbolId =
      entries && entries.length > 0 ? entries[0].sym : { module: 'dedukt.core', id: 0 };
    return { kind: 'App', sym, name, typeArgs };
  }

  private trySynthBuiltinAppMethodCall(
    env: TypeEnv,
    recvTy: AppType,
    mem: MemberAccess,
    call: CallExpr,
  ): Type | null {
    const args = call.args.map((a) => a.value);
    const m = mem.member;

    if (recvTy.name === 'TaskScope' && m === 'spawn') {
      if (args.length !== 1) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'TaskScope.spawn' expects 1 work closure argument, got ${args.length}`,
        );
      }
      const workExpr = args[0];
      const workTy = this.synth(env, workExpr);
      const validParams =
        workTy.kind === 'Func' &&
        (workTy.params.length === 0 ||
          (workTy.params.length === 1 && equalType(workTy.params[0].type, T_UNIT)));
      if (!validParams) {
        throw new DeduktDiagnosticError(
          'E4030',
          call.span,
          `'TaskScope.spawn' expects a closure '() -> T' (or '(Unit) -> T'), got '${formatType(workTy)}'`,
        );
      }
      // [CONC-SAFE-001]: Enforce Sendable / Sync safety on all captured outer bindings
      if (workExpr.kind === 'LambdaExpr') {
        this.enforceSpawnCaptureSafety(workExpr);
      }
      const taskRetTy =
        call.typeArgs.length === 1
          ? this.resolveAstType(call.typeArgs[0].type)
          : workTy.ret;
      return this.makeBuiltinAppType('Task', [taskRetTy]);
    }

    if (recvTy.name === 'Task') {
      const elemTy = recvTy.typeArgs[0] ?? T_ANY;
      if (m === 'await') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Task.await' expects 0 arguments`);
        }
        return elemTy;
      }
      if (m === 'cancel') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Task.cancel' expects 0 arguments`);
        }
        return T_UNIT;
      }
    }

    if (recvTy.name === 'Atomic') {
      const elemTy = recvTy.typeArgs[0] ?? T_ANY;
      if (m === 'load') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Atomic.load' expects 0 arguments`);
        }
        return elemTy;
      }
      if (m === 'store') {
        if (args.length !== 1) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Atomic.store' expects 1 argument`);
        }
        this.check(env, args[0], elemTy);
        return T_UNIT;
      }
      if (m === 'compareAndSet') {
        if (args.length !== 2) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Atomic.compareAndSet' expects 2 arguments`);
        }
        this.check(env, args[0], elemTy);
        this.check(env, args[1], elemTy);
        return T_BOOL;
      }
    }

    if (recvTy.name === 'Mutex') {
      const elemTy = recvTy.typeArgs[0] ?? T_ANY;
      if (m === 'lock') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Mutex.lock' expects 0 arguments`);
        }
        return elemTy;
      }
      if (m === 'unlock') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Mutex.unlock' expects 0 arguments`);
        }
        return T_UNIT;
      }
      if (m === 'withLock') {
        if (args.length !== 1) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Mutex.withLock' expects 1 function argument`);
        }
        const fnTy = this.synth(env, args[0]);
        if (fnTy.kind !== 'Func' || fnTy.params.length !== 1) {
          throw new DeduktDiagnosticError(
            'E4030',
            call.span,
            `'Mutex.withLock' expects a function '(guarded : ${formatType(elemTy)}) -> R'`,
          );
        }
        if (!isSubtype(elemTy, fnTy.params[0].type, this.resolved.symbols)) {
          throw new DeduktDiagnosticError(
            'E4030',
            call.span,
            `'Mutex.withLock' callback parameter '${formatType(fnTy.params[0].type)}' does not match guarded type '${formatType(elemTy)}'`,
          );
        }
        return fnTy.ret;
      }
    }

    if (recvTy.name === 'Channel') {
      const elemTy = recvTy.typeArgs[0] ?? T_ANY;
      if (m === 'send') {
        if (args.length !== 1) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Channel.send' expects 1 argument`);
        }
        const valTy = this.synth(env, args[0]);
        if (!isSubtype(valTy, elemTy, this.resolved.symbols)) {
          throw new DeduktDiagnosticError(
            'E4030',
            call.span,
            `'Channel<${formatType(elemTy)}>.send' expects '${formatType(elemTy)}', got '${formatType(valTy)}'`,
          );
        }
        return T_UNIT;
      }
      if (m === 'receive') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Channel.receive' expects 0 arguments`);
        }
        return this.makeBuiltinAppType('Option', [elemTy]);
      }
      if (m === 'close') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Channel.close' expects 0 arguments`);
        }
        return T_UNIT;
      }
    }

    if (recvTy.name === 'Option') {
      const elemTy = recvTy.typeArgs[0] ?? T_ANY;
      if (m === 'isSome' || m === 'isNone') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Option.${m}' expects 0 arguments`);
        }
        return T_BOOL;
      }
      if (m === 'unwrap') {
        if (args.length !== 0) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Option.unwrap' expects 0 arguments`);
        }
        return elemTy;
      }
      if (m === 'unwrapOr') {
        if (args.length !== 1) {
          throw new DeduktDiagnosticError('E4030', call.span, `'Option.unwrapOr' expects 1 argument`);
        }
        this.check(env, args[0], elemTy);
        return elemTy;
      }
    }

    if (BUILTIN_THROWABLE_SUBTYPES.has(recvTy.name)) {
      if (m === 'message' && args.length === 0) return T_STRING;
      if (m === 'suppressedCount' && args.length === 0) return T_INT64;
    }

    return null;
  }

  /**
   * `[CONC-SAFE-001]` (O10, O13.3): Collects all free bindings captured by a
   * `spawn` lambda and validates them via `checkSpawnCaptures` (emitting `E4010`
   * on unsynchronized mutable or non-Sendable captures).
   */
  private enforceSpawnCaptureSafety(lam: LambdaExpr): void {
    const localSyms = new Set<string>();
    for (const p of lam.params) {
      const ps = this.resolved.paramSymbols.get(p);
      if (ps) localSyms.add(symbolKey(ps));
    }

    const collectLocalsInStmt = (stmt: Stmt): void => {
      switch (stmt.kind) {
        case 'ValBind':
        case 'MutBind': {
          const s = this.resolved.declSymbols.get(stmt);
          if (s) localSyms.add(symbolKey(s));
          collectLocalsInExpr(stmt.init);
          break;
        }
        case 'MultiBind': {
          const syms = this.resolved.multiBindSymbols.get(stmt) ?? [];
          for (const s of syms) if (s) localSyms.add(symbolKey(s));
          collectLocalsInExpr(stmt.init);
          break;
        }
        case 'ExprStmt':
          collectLocalsInExpr(stmt.expr);
          break;
        case 'ReturnExpr':
          if (stmt.value) collectLocalsInExpr(stmt.value);
          break;
        case 'ThrowExpr':
          collectLocalsInExpr(stmt.value);
          break;
        case 'DeclStmt': {
          const s = this.resolved.declSymbols.get(stmt.decl);
          if (s) localSyms.add(symbolKey(s));
          break;
        }
      }
    };

    const collectLocalsInExpr = (e: Expr): void => {
      switch (e.kind) {
        case 'BlockExpr':
          for (const st of e.stmts) collectLocalsInStmt(st);
          collectLocalsInExpr(e.result);
          break;
        case 'IfExpr':
          collectLocalsInExpr(e.cond);
          collectLocalsInExpr(e.thenBranch);
          collectLocalsInExpr(e.elseBranch);
          break;
        case 'WhenExpr':
          if (e.scrutinee) collectLocalsInExpr(e.scrutinee);
          for (const b of e.branches) {
            for (const pat of b.patterns) {
              const bs = this.resolved.patternBinders.get(pat);
              if (bs) localSyms.add(symbolKey(bs));
            }
            if (b.guard) collectLocalsInExpr(b.guard);
            collectLocalsInExpr(b.body);
          }
          break;
        case 'TryExpr':
          collectLocalsInExpr(e.body);
          for (const c of e.catches) {
            const bs = this.resolved.catchBinderSymbols.get(c);
            if (bs) localSyms.add(symbolKey(bs));
            collectLocalsInExpr(c.body);
          }
          if (e.finallyBlock) collectLocalsInExpr(e.finallyBlock);
          break;
        case 'LambdaExpr':
          for (const p of e.params) {
            const ps = this.resolved.paramSymbols.get(p);
            if (ps) localSyms.add(symbolKey(ps));
          }
          collectLocalsInExpr(e.body);
          break;
        case 'CallExpr':
          collectLocalsInExpr(e.callee);
          for (const a of e.args) collectLocalsInExpr(a.value);
          break;
        case 'MemberAccess':
          collectLocalsInExpr(e.receiver);
          break;
        case 'IndexExpr':
          collectLocalsInExpr(e.receiver);
          for (const i of e.indices) collectLocalsInExpr(i);
          break;
        case 'TupleExpr':
          for (const el of e.elements) collectLocalsInExpr(el);
          break;
        case 'ReturnExpr':
          if (e.value) collectLocalsInExpr(e.value);
          break;
        case 'ThrowExpr':
          collectLocalsInExpr(e.value);
          break;
        default:
          break;
      }
    };

    collectLocalsInExpr(lam.body);

    const seen = new Set<string>();
    const captures: SpawnCapture[] = [];

    const visitExpr = (e: Expr): void => {
      switch (e.kind) {
        case 'Ident': {
          const refs = this.resolved.identRefs.get(e);
          if (!refs || refs.length !== 1) return;
          const entry = refs[0];
          if (
            entry.kind === 'BuiltinOp' ||
            entry.kind === 'BuiltinType' ||
            entry.kind === 'Context' ||
            entry.kind === 'Sealed'
          ) {
            return;
          }
          const k = symbolKey(entry.sym);
          if (localSyms.has(k) || seen.has(k)) return;
          seen.add(k);
          const symTy = this.symbolTypes.get(k);
          if (!symTy) return;
          captures.push({
            name: entry.name,
            type: symTy,
            isMutBinding: entry.isMut,
            isSharedByRef: true,
            span: e.span,
          });
          return;
        }
        case 'BlockExpr':
          for (const st of e.stmts) {
            if (st.kind === 'ValBind' || st.kind === 'MutBind' || st.kind === 'MultiBind') {
              visitExpr(st.init);
            } else if (st.kind === 'ExprStmt') {
              visitExpr(st.expr);
            } else if (st.kind === 'ReturnExpr' && st.value) {
              visitExpr(st.value);
            } else if (st.kind === 'ThrowExpr') {
              visitExpr(st.value);
            }
          }
          visitExpr(e.result);
          return;
        case 'IfExpr':
          visitExpr(e.cond);
          visitExpr(e.thenBranch);
          visitExpr(e.elseBranch);
          return;
        case 'WhenExpr':
          if (e.scrutinee) visitExpr(e.scrutinee);
          for (const b of e.branches) {
            if (b.guard) visitExpr(b.guard);
            visitExpr(b.body);
          }
          return;
        case 'TryExpr':
          visitExpr(e.body);
          for (const c of e.catches) visitExpr(c.body);
          if (e.finallyBlock) visitExpr(e.finallyBlock);
          return;
        case 'LambdaExpr':
          visitExpr(e.body);
          return;
        case 'CallExpr':
          visitExpr(e.callee);
          for (const a of e.args) visitExpr(a.value);
          return;
        case 'MemberAccess':
          visitExpr(e.receiver);
          return;
        case 'IndexExpr':
          visitExpr(e.receiver);
          for (const i of e.indices) visitExpr(i);
          return;
        case 'TupleExpr':
          for (const el of e.elements) visitExpr(el);
          return;
        case 'ReturnExpr':
          if (e.value) visitExpr(e.value);
          return;
        case 'ThrowExpr':
          visitExpr(e.value);
          return;
        default:
          return;
      }
    };

    visitExpr(lam.body);

    if (captures.length > 0) {
      checkSpawnCaptures(captures, this.resolved.symbols);
    }
  }

}
