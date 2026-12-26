import { AbstractDeclarationContext, AngleCircumfixContext, AttachmentContext, BarCircumfixContext, ChainSegmentContext, ChainSeparatorContext, CircumfixExprContext, CircumfixPrimaryExprContext, AnonymousFuncExprContext, AnonymousFuncPrimaryExprContext, AnnotationContext, BinderOrConstPatternContext, BlockContext, BracePrimaryExprContext, CallArgContext, CallArgsContext, CallArgsSuffixContext, ConstraintContext, DeduktFileContext, DefinitionStatementContext, DependentArrowTypeArgContext, DependentFunctionTypeContext, DestructurePatternContext, DoBlockPrimaryExprContext, EffectTypeArgContext, EmptyListLiteralContext, ExprContext, ExprPatternContext, FunctionTypeContext, GenericParamContext, GenericParamsContext, GroupedTypeContext, HeadedItemContext, IdentExprContext, IfExprContext, IfPrimaryExprContext, IndexAccessSuffixContext, InspectionExprContext, JuxtaChainContext, MacroSymExprContext, LiteralContext, LiteralExprContext, LiteralPatternContext, MemberAccessSuffixContext, NamedArgumentContext, NamedOrAppliedTypeContext, NamedParamContext, NonFunctionTypeContext, NormCircumfixContext, NotationDeclarationContext, OperatorChainContext, OperatorTokenContext, ParenExprContext, PatternContext, PipePlaceholderExprContext, PositionalArgumentContext, PostfixExprContext,
  PostfixSuffixContext, PrimaryExprContext, ProductTypeArgContext, ProductTypeContext, QualifiedNameContext, QuoteExprContext, QuotePrimaryExprContext, RangeTestPatternContext, RelationTypeContext, ReturnStatementContext, ScriptAttachmentSuffixContext, SimpleFunctionTypeContext, SpliceExprContext, SplicePrimaryExprContext, SubscriptAttachmentContext, SuperscriptAttachmentContext, StatementContext, SumTypeContext, TypeArgContext, TypeArgExprContext, TypeArgsContext, TypeArgsSuffixContext, TypeAtomContext, TypeExprContext, TypeTestPatternContext, UnitTypeContext, UnnamedContextContext, UnresolvedOrArrowArgContext, UsingStatementContext, VarianceTypeArgContext, WhenBranchContext, WhenExprContext, WhileLoopContext, TryExprContext, TryPrimaryExprContext, WhenPrimaryExprContext, WildcardPatternContext } from '../generated/DeduKtParser.ts';
import type { AbstractDecl, Annotation, BlockExpr, CallArg, CallExpr, CatchClause, CircumfixExpr, Constraint, ConstraintOp, ContextDecl, Decl, DefDecl, Expr, FloatLit, FunctionType, GenericParam, IfExpr, InspectionExpr, IntLit, JuxtaChain, LambdaExpr, LiteralExpr, MacroSymExpr, ModuleNode, MultiBind, MutBind, NamedType, NotationCategory, NotationDecl, NotationMetavar, OperatorTokenNode, Param, Pattern, QuoteExpr, ReturnExpr, ScriptAttachment, SealedDecl, SealedVariantRef, SourceSpan, SpliceExpr, Stmt, SubscriptExpr, SuperscriptExpr, SurfaceChainSegment, SurfaceChainSeparator, SurfaceOpChain, ThrowExpr, TryExpr, TupleExpr, TypeArg, TypeExpr, UnitLit, UsingDecl, ValBind, Variance, WhenBranch, WhenExpr } from '../ast/index.ts';
import { DeduktDiagnosticError, UnsupportedNodeError } from '../diagnostics/index.ts';
import type { TokenLike } from './TokenLike.ts';
import type { RuleContextLike } from './RuleContextLike.ts';
import type { LowerHelpers } from './LowerHelpers.ts';
import type { LowerHooks } from './LowerHooks.ts';
import { spanFromTokens, spanOf, mergeSpans, NOTATION_CATEGORIES, unescapeLiteralBody, collectIdentOccurrences } from './lower.ts';

export class CoreLowerer {
  private readonly file?: string;
  private readonly hooks?: LowerHooks;
  private readonly allowSurface: boolean;
  private readonly allowTry: boolean;
  private readonly helpers: LowerHelpers;
  private readonly scopeStack: Set<string>[];

  constructor(
    file?: string,
    hooks?: LowerHooks,
    allowSurface = false,
    knownNames?: ReadonlySet<string>,
    allowTry = false,
  ) {
    this.file = file;
    this.hooks = hooks;
    this.allowSurface = allowSurface;
    this.allowTry = allowTry;
    this.scopeStack = knownNames ? [new Set(knownNames)] : [];
    this.helpers = {
      lowerJuxtaChain: (ctx) => this.lowerJuxtaChain(ctx),
      spanOf: (ctx) => this.span(ctx),
    };
  }

  private pushScope(initial?: Iterable<string>): Set<string> {
    const frame = new Set<string>(initial);
    this.scopeStack.push(frame);
    return frame;
  }

  private popScope(): void {
    this.scopeStack.pop();
  }

  private declareInCurrentScope(name: string): void {
    if (name === '_' || this.scopeStack.length === 0) return;
    this.scopeStack[this.scopeStack.length - 1].add(name);
  }

  private isNameInScope(name: string): boolean {
    for (let i = this.scopeStack.length - 1; i >= 0; i--) {
      if (this.scopeStack[i].has(name)) return true;
    }
    return false;
  }

  private precollectDeclaredNames(stmts: StatementContext[]): string[] {
    const names: string[] = [];
    for (const s of stmts) {
      const def = s.definitionStatement();
      if (def) {
        for (const b of def.header().nameList().binderName()) {
          const t = b.getText();
          if (t !== '_') names.push(t);
        }
        continue;
      }
      const abs = s.abstractDeclaration();
      if (abs) {
        for (const b of abs.headerWithConstraint().nameList().binderName()) {
          const t = b.getText();
          if (t !== '_') names.push(t);
        }
      }
    }
    return names;
  }

  private span(ctx: RuleContextLike): SourceSpan {
    return spanOf(ctx, this.file);
  }

  private tokenSpan(tok: TokenLike): SourceSpan {
    return spanFromTokens(tok, tok, this.file);
  }

  // --------------------------------------------------------------------------
  // File & Top-Level Items
  // --------------------------------------------------------------------------

  lowerFile(tree: DeduktFileContext): ModuleNode {
    let pkg: string | null = null;
    const decls: Decl[] = [];
    const script: Stmt[] = [];

    // Pre-collect top-level declared names so [PATL-DECL-001] distinguishes
    // constants in the declaring scope from implicit notation metavariables.
    const topStmts: StatementContext[] = [];
    for (const item of tree.topItem()) {
      if (item instanceof UnnamedContextContext) {
        topStmts.push(...item.block().statement());
      } else if (item instanceof HeadedItemContext) {
        topStmts.push(item.statement());
      }
    }
    this.pushScope(this.precollectDeclaredNames(topStmts));
    try {
    for (const item of tree.topItem()) {
      if (item instanceof UnnamedContextContext) {
        const blk = item.block();
        for (const stmtCtx of blk.statement()) {
          const lowered = this.lowerStatement(stmtCtx, 'unnamed-context');
          if (lowered.kind === 'PackageMarker') {
            pkg = lowered.pkg;
          } else if (lowered.kind === 'DeclStmt') {
            decls.push(lowered.decl);
          } else {
            script.push(lowered);
          }
        }
      } else if (item instanceof HeadedItemContext) {
        const lowered = this.lowerStatement(item.statement(), 'top-level');
        if (lowered.kind === 'PackageMarker') {
          pkg = lowered.pkg;
        } else if (lowered.kind === 'DeclStmt') {
          decls.push(lowered.decl);
        } else {
          script.push(lowered);
        }
      } else {
        throw new UnsupportedNodeError(item.constructor.name, this.span(item));
      }
    }

    return {
      kind: 'Module',
      pkg,
      decls,
      script,
      span: this.span(tree),
    };
    } finally {
      this.popScope();
    }
  }

  // --------------------------------------------------------------------------
  // Statements & Declarations
  // --------------------------------------------------------------------------

  private lowerStatement(
    ctx: StatementContext,
    mode: 'top-level' | 'unnamed-context' | 'context' | 'expr-block',
  ): Stmt | { readonly kind: 'PackageMarker'; readonly pkg: string } {
    const pkgStmt = ctx.packageStatement();
    if (pkgStmt) {
      if (mode !== 'top-level' && mode !== 'unnamed-context') {
        throw new UnsupportedNodeError('NestedPackageStatement', this.span(pkgStmt));
      }
      return {
        kind: 'PackageMarker',
        pkg: this.lowerQualifiedName(pkgStmt.qualifiedName()).join('.'),
      };
    }

    const annotations = ctx.annotation().map((a) => this.lowerAnnotation(a));

    const localBlk = ctx.localBlock();
    if (localBlk) {
      throw new UnsupportedNodeError('LocalBlock', this.span(localBlk));
    }

    const usingStmt = ctx.usingStatement();
    if (usingStmt) {
      const decl = this.lowerUsingDecl(usingStmt, annotations);
      return { kind: 'DeclStmt', decl, span: decl.span };
    }

    const axiomDecl = ctx.axiomDeclaration();
    if (axiomDecl) {
      throw new UnsupportedNodeError('AxiomDecl', this.span(axiomDecl));
    }

    const notationDecl = ctx.notationDeclaration();
    if (notationDecl) {
      if (!this.allowSurface) {
        throw new UnsupportedNodeError('NotationDecl', this.span(notationDecl));
      }
      const decl = this.lowerNotationDecl(notationDecl, annotations);
      return { kind: 'DeclStmt', decl, span: decl.span };
    }

    const mutStmt = ctx.mutationStatement();
    if (mutStmt) {
      const targetTxt = mutStmt.assignableTarget().getText();
      if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(targetTxt)) {
        throw new UnsupportedNodeError('ComplexMutationTarget', this.span(mutStmt));
      }
      const targetSpan = this.span(mutStmt.assignableTarget());
      const value = this.lowerExpr(mutStmt.expr());
      return {
        kind: 'AssignStmt',
        target: { kind: 'Ident', name: targetTxt, span: targetSpan },
        value,
        span: this.span(mutStmt),
      };
    }

    const loopStmt = ctx.loopStatement();
    if (loopStmt) {
      if (loopStmt instanceof WhileLoopContext) {
        const cond = this.lowerExpr(loopStmt.expr());
        const body = this.lowerBlockExpr(loopStmt.block());
        return {
          kind: 'WhileStmt',
          cond,
          body,
          span: this.span(loopStmt),
        };
      }
      throw new UnsupportedNodeError('ForLoop', this.span(loopStmt));
    }

    const defStmt = ctx.definitionStatement();
    if (defStmt) {
      return this.lowerDefinitionStatement(defStmt, annotations, mode);
    }

    const absDecl = ctx.abstractDeclaration();
    if (absDecl) {
      const decl = this.lowerAbstractDecl(absDecl, annotations);
      return { kind: 'DeclStmt', decl, span: decl.span };
    }

    const retStmt = ctx.returnStatement();
    if (retStmt) {
      if (annotations.length > 0) {
        throw new UnsupportedNodeError('AnnotatedReturnStatement', this.span(ctx));
      }
      return this.lowerReturnStatement(retStmt);
    }

    const jumpStmt = ctx.jumpStatement();
    if (jumpStmt) {
      if (annotations.length > 0) {
        throw new UnsupportedNodeError('AnnotatedJumpStatement', this.span(ctx));
      }
      if (jumpStmt.BREAK()) {
        throw new UnsupportedNodeError('BreakStatement', this.span(jumpStmt));
      }
      if (jumpStmt.CONTINUE()) {
        throw new UnsupportedNodeError('ContinueStatement', this.span(jumpStmt));
      }
      const throwExpr = jumpStmt.expr();
      if (jumpStmt.THROW() && throwExpr) {
        const node: ThrowExpr = {
          kind: 'ThrowExpr',
          value: this.lowerExpr(throwExpr),
          span: this.span(jumpStmt),
        };
        return node;
      }
      throw new UnsupportedNodeError('JumpStatement', this.span(jumpStmt));
    }

    const exprStmt = ctx.expressionStatement();
    if (exprStmt) {
      if (annotations.length > 0) {
        throw new UnsupportedNodeError('AnnotatedExpressionStatement', this.span(ctx));
      }
      return {
        kind: 'ExprStmt',
        expr: this.lowerExpr(exprStmt.expr()),
        span: this.span(exprStmt),
      };
    }

    throw new UnsupportedNodeError(ctx.constructor.name, this.span(ctx));
  }

  private lowerUsingDecl(
    ctx: UsingStatementContext,
    annotations: Annotation[],
  ): UsingDecl {
    return {
      kind: 'UsingDecl',
      isLocal: ctx.LOCAL() !== null,
      target: this.lowerExpr(ctx.expr()),
      annotations,
      span: this.span(ctx),
    };
  }

  private lowerAbstractDecl(
    ctx: AbstractDeclarationContext,
    annotations: Annotation[],
  ): AbstractDecl {
    if (ctx.SEALED()) {
      throw new UnsupportedNodeError('AbstractSealedDecl', this.span(ctx));
    }
    if (ctx.ENUM()) {
      throw new UnsupportedNodeError('AbstractEnumDecl', this.span(ctx));
    }
    const hdr = ctx.headerWithConstraint();
    const names = this.lowerNameList(hdr.nameList());
    const gp = hdr.genericParams();
    const genericParams = gp ? this.lowerGenericParams(gp) : [];
    const constraints = hdr.constraint().map((c) => this.lowerConstraint(c));
    return {
      kind: 'AbstractDecl',
      names,
      isLocal: ctx.LOCAL() !== null,
      isMut: ctx.MUT() !== null,
      genericParams,
      constraints,
      annotations,
      span: this.span(ctx),
    };
  }

  private lowerDefinitionStatement(
    ctx: DefinitionStatementContext,
    annotations: Annotation[],
    mode: 'top-level' | 'unnamed-context' | 'context' | 'expr-block',
  ): Stmt {
    const span = this.span(ctx);
    const isLocal = ctx.LOCAL() !== null;
    const isLazy = ctx.LAZY() !== null;
    const isMut = ctx.MUT() !== null;
    const isSealed = ctx.SEALED() !== null;
    const isEnum = ctx.ENUM() !== null;

    if (isEnum) {
      throw new UnsupportedNodeError('EnumDecl', span);
    }
    if (isLazy) {
      throw new UnsupportedNodeError('LazyBinding', span);
    }

    const hdr = ctx.header();
    const names = this.lowerNameList(hdr.nameList());
    const gpCtx = hdr.genericParams();
    const genericParams = gpCtx ? this.lowerGenericParams(gpCtx) : [];
    const constraints = hdr.constraint().map((c) => this.lowerConstraint(c));

    // O9: sealed S<...> := V1 + V2 + ...;
    if (isSealed) {
      if (isMut) {
        throw new UnsupportedNodeError('MutableSealedDecl', span);
      }
      if (names.length !== 1) {
        throw new UnsupportedNodeError('MultiNameSealedDecl', span);
      }
      const variants = this.lowerSealedVariants(ctx.expr());
      const sealedDecl: SealedDecl = {
        kind: 'SealedDecl',
        name: names[0],
        isLocal,
        genericParams,
        constraints,
        variants,
        annotations,
        span,
      };
      return { kind: 'DeclStmt', decl: sealedDecl, span };
    }

    // [DECL-MULTI-001..002]: x1, ..., xn : T := e;
    if (names.length > 1) {
      if (genericParams.length > 0) {
        throw new UnsupportedNodeError('GenericMultiBind', span);
      }
      if (annotations.length > 0) {
        throw new UnsupportedNodeError('AnnotatedMultiBind', span);
      }
      const typeAnn = this.extractSingleTypeAnnotation(constraints, span);
      const multiBind: MultiBind = {
        kind: 'MultiBind',
        names,
        isLocal,
        isMut,
        typeAnn,
        init: this.lowerExpr(ctx.expr()),
        span,
      };
      return multiBind;
    }

    const name = names[0];
    const typeAnn = this.extractOptionalTypeAnnotation(constraints);
    const rhsBlock = this.tryUnwrapBareBlock(ctx.expr());

    // [PAR-BLOCK-001]: A bare block RHS whose declared type is not a function
    // type defines a ContextDecl (template or singleton context).
    const isFunctionTyped = typeAnn !== null && typeAnn.kind === 'FunctionType';
    if (rhsBlock !== null && !isMut && !isFunctionTyped) {
      const members = this.lowerContextMembers(rhsBlock);
      const ctxDecl: ContextDecl = {
        kind: 'ContextDecl',
        name,
        isLocal,
        genericParams,
        constraints,
        members,
        annotations,
        span,
      };
      return { kind: 'DeclStmt', decl: ctxDecl, span };
    }

    // Inside an expression block or unnamed script context, simple value/mutable
    // bindings (without generics/extra constraints/annotations) lower to
    // ValBind / MutBind.
    const isSimpleLocalBinding =
      (mode === 'expr-block' || mode === 'unnamed-context') &&
      genericParams.length === 0 &&
      annotations.length === 0 &&
      !(typeAnn?.kind === 'FunctionType' && rhsBlock !== null) &&
      (constraints.length === 0 ||
        (constraints.length === 1 &&
          constraints[0].op === ':' &&
          constraints[0].types.length === 1));

    if (isSimpleLocalBinding) {
      const init = this.lowerExpr(ctx.expr());
      if (isMut) {
        const mutBind: MutBind = {
          kind: 'MutBind',
          name,
          isLocal,
          typeAnn,
          init,
          span,
        };
        return mutBind;
      }
      const valBind: ValBind = {
        kind: 'ValBind',
        name,
        isLocal,
        typeAnn,
        init,
        span,
      };
      return valBind;
    }

    // General top-level or context definition (functions, constants, generic defs)
    const init = this.lowerExpr(ctx.expr());
    const defDecl: DefDecl = {
      kind: 'DefDecl',
      name,
      isLocal,
      isMut,
      genericParams,
      constraints,
      typeAnn,
      init,
      annotations,
      span,
    };
    return { kind: 'DeclStmt', decl: defDecl, span };
  }

  private lowerContextMembers(block: BlockContext): (Decl | Stmt)[] {
    const stmts = block.statement();
    this.pushScope(this.precollectDeclaredNames(stmts));
    try {
      const members: (Decl | Stmt)[] = [];
      for (const stmtCtx of stmts) {
        const lowered = this.lowerStatement(stmtCtx, 'context');
        if (lowered.kind === 'PackageMarker') {
          throw new UnsupportedNodeError('NestedPackageStatement', this.span(stmtCtx));
        }
        if (lowered.kind === 'DeclStmt') {
          members.push(lowered.decl);
        } else {
          members.push(lowered);
        }
      }
      return members;
    } finally {
      this.popScope();
    }
  }

  private lowerSealedVariants(exprCtx: ExprContext): SealedVariantRef[] {
    const opChain = exprCtx.operatorChain();
    if (!opChain) {
      throw new UnsupportedNodeError('SealedVariantExpr', this.span(exprCtx));
    }
    const segs = opChain.chainSegment();
    if (segs.length !== 1) {
      throw new UnsupportedNodeError('BacktickInSealedDecl', this.span(opChain));
    }
    const seg = segs[0];
    if (seg.operatorToken().length > 0) {
      throw new UnsupportedNodeError('UnaryOpInSealedDecl', this.span(seg));
    }
    for (const sep of seg.chainSeparator()) {
      const ops = sep.operatorToken();
      if (ops.length !== 1 || ops[0].getText() !== '+') {
        throw new UnsupportedNodeError(
          'NonSumSeparatorInSealedDecl',
          this.span(sep),
          sep.getText(),
        );
      }
    }
    return seg.juxtaChain().map((jc) => {
      const postfixes = jc.postfixExpr();
      if (postfixes.length !== 1) {
        throw new UnsupportedNodeError('JuxtaInSealedDecl', this.span(jc));
      }
      return this.lowerSealedVariantRef(postfixes[0]);
    });
  }

  private lowerSealedVariantRef(ctx: PostfixExprContext): SealedVariantRef {
    const prim = ctx.primaryExpr();
    if (!(prim instanceof IdentExprContext)) {
      throw new UnsupportedNodeError('NonIdentSealedVariant', this.span(ctx));
    }
    const name: string[] = [prim.IDENT().getText()];
    let typeArgs: TypeArg[] = [];
    const suffixes = ctx.postfixSuffix();
    for (let i = 0; i < suffixes.length; i++) {
      const suf = suffixes[i];
      if (suf instanceof MemberAccessSuffixContext && typeArgs.length === 0) {
        name.push(suf.DOT_NAME().getText().slice(1));
      } else if (suf instanceof TypeArgsSuffixContext && i === suffixes.length - 1) {
        typeArgs = this.lowerTypeArgs(suf.typeArgs());
      } else {
        throw new UnsupportedNodeError('UnsupportedSealedVariantSuffix', this.span(suf));
      }
    }
    return {
      kind: 'SealedVariantRef',
      name,
      typeArgs,
      span: this.span(ctx),
    };
  }

  private lowerReturnStatement(ctx: ReturnStatementContext): ReturnExpr {
    const exprCtx = ctx.expr();
    return {
      kind: 'ReturnExpr',
      value: exprCtx ? this.lowerExpr(exprCtx) : null,
      span: this.span(ctx),
    };
  }

  // --------------------------------------------------------------------------
  // Headers, Annotations, Generics & Constraints
  // --------------------------------------------------------------------------

  private lowerAnnotation(ctx: AnnotationContext): Annotation {
    const callArgsCtx = ctx.callArgs();
    return {
      kind: 'Annotation',
      name: ctx.IDENT().getText(),
      args: callArgsCtx ? this.lowerCallArgs(callArgsCtx) : [],
      span: this.span(ctx),
    };
  }

  private lowerNameList(ctx: { binderName(): { getText(): string }[] }): string[] {
    return ctx.binderName().map((b) => b.getText());
  }

  private lowerQualifiedName(ctx: QualifiedNameContext): string[] {
    const parts = [ctx.IDENT().getText()];
    for (const dn of ctx.DOT_NAME()) {
      parts.push(dn.getText().slice(1));
    }
    return parts;
  }

  private lowerGenericParams(ctx: GenericParamsContext): GenericParam[] {
    return ctx.genericParam().map((gp) => this.lowerGenericParam(gp));
  }

  private lowerGenericParam(ctx: GenericParamContext): GenericParam {
    const vm = ctx.varianceModifier();
    let variance: Variance = 'Invariant';
    if (vm) {
      variance = vm.IN() ? 'Contravariant' : 'Covariant';
    }
    return {
      kind: 'GenericParam',
      variance,
      names: this.lowerNameList(ctx.nameList()),
      constraints: ctx.constraint().map((c) => this.lowerConstraint(c)),
      span: this.span(ctx),
    };
  }

  private lowerConstraint(ctx: ConstraintContext): Constraint {
    const opText = ctx.constraintOp().getText() as ConstraintOp;
    const types = ctx.constraintList().typeExpr().map((t) => this.lowerTypeExpr(t));
    return {
      kind: 'Constraint',
      op: opText,
      types,
      span: this.span(ctx),
    };
  }

  private extractOptionalTypeAnnotation(constraints: Constraint[]): TypeExpr | null {
    const colon = constraints.find((c) => c.op === ':' && c.types.length === 1);
    return colon ? colon.types[0] : null;
  }

  private extractSingleTypeAnnotation(
    constraints: Constraint[],
    span: SourceSpan,
  ): TypeExpr | null {
    if (constraints.length === 0) return null;
    if (
      constraints.length === 1 &&
      constraints[0].op === ':' &&
      constraints[0].types.length === 1
    ) {
      return constraints[0].types[0];
    }
    throw new UnsupportedNodeError('ComplexMultiBindConstraint', span);
  }

  // --------------------------------------------------------------------------
  // Type Expressions
  // --------------------------------------------------------------------------

  private lowerTypeExpr(ctx: TypeExprContext): TypeExpr {
    const qp = ctx.quantifiedProp();
    if (qp) {
      throw new UnsupportedNodeError('QuantifiedProp', this.span(qp));
    }
    const annotations = ctx.annotation().map((a) => this.lowerAnnotation(a));
    const fnType = ctx.functionType();
    if (!fnType) {
      throw new UnsupportedNodeError('TypeExpr', this.span(ctx));
    }
    return this.lowerFunctionType(fnType, annotations);
  }

  private lowerFunctionType(
    ctx: FunctionTypeContext,
    annotations: Annotation[],
  ): TypeExpr {
    if (ctx instanceof DependentFunctionTypeContext) {
      const params = ctx.namedParam().map((p) => this.lowerNamedParam(p));
      const fn: FunctionType = {
        kind: 'FunctionType',
        params,
        returnType: this.lowerTypeExpr(ctx.typeExpr()),
        annotations,
        span: this.span(ctx),
      };
      return fn;
    }
    if (ctx instanceof SimpleFunctionTypeContext) {
      const paramType = this.lowerRelationType(ctx.relationType());
      const param: Param = {
        kind: 'Param',
        name: null,
        type: paramType,
        span: paramType.span,
      };
      const fn: FunctionType = {
        kind: 'FunctionType',
        params: [param],
        returnType: this.lowerTypeExpr(ctx.typeExpr()),
        annotations,
        span: this.span(ctx),
      };
      return fn;
    }
    if (ctx instanceof NonFunctionTypeContext) {
      if (annotations.length > 0) {
        throw new UnsupportedNodeError('AnnotatedNonFunctionType', this.span(ctx));
      }
      return this.lowerRelationType(ctx.relationType());
    }
    throw new UnsupportedNodeError(ctx.constructor.name, this.span(ctx));
  }

  private lowerNamedParam(ctx: NamedParamContext): Param {
    return {
      kind: 'Param',
      name: ctx.binderName().getText(),
      type: this.lowerTypeExpr(ctx.typeExpr()),
      span: this.span(ctx),
    };
  }

  private lowerRelationType(ctx: RelationTypeContext): TypeExpr {
    const relOp = ctx.relationOp();
    if (relOp) {
      throw new UnsupportedNodeError('RelationType', this.span(ctx), relOp.getText());
    }
    return this.lowerSumType(ctx.sumType(0)!);
  }

  private lowerSumType(ctx: SumTypeContext): TypeExpr {
    const prods = ctx.productType().map((p) => this.lowerProductType(p));
    if (prods.length === 1) return prods[0];
    for (const sym of ctx.SYMBOL()) {
      if (sym.getText() !== '+') {
        throw new UnsupportedNodeError('SumTypeOperator', this.span(ctx), sym.getText());
      }
    }
    return {
      kind: 'SumType',
      variants: prods,
      span: this.span(ctx),
    };
  }

  private lowerProductType(ctx: ProductTypeContext): TypeExpr {
    const atoms = ctx.typeAtom().map((a) => this.lowerTypeAtom(a));
    if (atoms.length === 1) return atoms[0];
    return {
      kind: 'ProductType',
      fields: atoms,
      span: this.span(ctx),
    };
  }

  private lowerTypeAtom(ctx: TypeAtomContext): TypeExpr {
    if (ctx instanceof GroupedTypeContext) {
      return this.lowerTypeExpr(ctx.typeExpr());
    }
    if (ctx instanceof UnitTypeContext) {
      return { kind: 'UnitType', span: this.span(ctx) };
    }
    if (ctx instanceof NamedOrAppliedTypeContext) {
      if (ctx.callArgs()) {
        throw new UnsupportedNodeError('DependentCallType', this.span(ctx));
      }
      const ta = ctx.typeArgs();
      const named: NamedType = {
        kind: 'NamedType',
        name: this.lowerQualifiedName(ctx.qualifiedName()),
        typeArgs: ta ? this.lowerTypeArgs(ta) : [],
        span: this.span(ctx),
      };
      return named;
    }
    throw new UnsupportedNodeError(ctx.constructor.name, this.span(ctx));
  }

  private lowerTypeArgs(ctx: TypeArgsContext): TypeArg[] {
    return ctx.typeArg().map((ta) => this.lowerTypeArg(ta));
  }

  private lowerTypeArg(ctx: TypeArgContext): TypeArg {
    const span = this.span(ctx);
    if (ctx instanceof VarianceTypeArgContext) {
      const vm = ctx.varianceModifier();
      const variance: Variance = vm.IN() ? 'Contravariant' : 'Covariant';
      return {
        kind: 'TypeArg',
        variance,
        type: this.lowerTypeExpr(ctx.typeExpr()),
        span,
      };
    }
    if (ctx instanceof DependentArrowTypeArgContext) {
      const fn: FunctionType = {
        kind: 'FunctionType',
        params: ctx.namedParam().map((p) => this.lowerNamedParam(p)),
        returnType: this.lowerTypeExpr(ctx.typeExpr()),
        annotations: [],
        span,
      };
      return { kind: 'TypeArg', variance: null, type: fn, span };
    }
    if (ctx instanceof ProductTypeArgContext) {
      const first = this.lowerProductType(ctx.productType());
      const rest = ctx.typeAtom().map((a) => this.lowerTypeAtom(a));
      const fields = first.kind === 'ProductType' ? [...first.fields, ...rest] : [first, ...rest];
      return {
        kind: 'TypeArg',
        variance: null,
        type: { kind: 'ProductType', fields, span },
        span,
      };
    }
    if (ctx instanceof EffectTypeArgContext) {
      const annotations = ctx.annotation().map((a) => this.lowerAnnotation(a));
      return {
        kind: 'TypeArg',
        variance: null,
        type: this.lowerFunctionType(ctx.functionType(), annotations),
        span,
      };
    }
    if (ctx instanceof UnresolvedOrArrowArgContext) {
      const lhs = this.lowerTypeArgExprAsType(ctx.typeArgExpr());
      const retCtx = ctx.typeExpr();
      if (retCtx) {
        const fn: FunctionType = {
          kind: 'FunctionType',
          params: [{ kind: 'Param', name: null, type: lhs, span: lhs.span }],
          returnType: this.lowerTypeExpr(retCtx),
          annotations: [],
          span,
        };
        return { kind: 'TypeArg', variance: null, type: fn, span };
      }
      return { kind: 'TypeArg', variance: null, type: lhs, span };
    }
    throw new UnsupportedNodeError(ctx.constructor.name, span);
  }

  private lowerTypeArgExprAsType(ctx: TypeArgExprContext): TypeExpr {
    if (ctx.SYMBOL().length > 0) {
      throw new UnsupportedNodeError('OperatorInTypeArg', this.span(ctx));
    }
    const jcs = ctx.juxtaChain();
    if (jcs.length !== 1 || jcs[0].postfixExpr().length !== 1) {
      throw new UnsupportedNodeError('ValueOrJuxtaTypeArg', this.span(ctx));
    }
    const pf = jcs[0].postfixExpr(0)!;
    const prim = pf.primaryExpr();
    if (prim instanceof IdentExprContext) {
      const name: string[] = [prim.IDENT().getText()];
      let typeArgs: TypeArg[] = [];
      const suffixes = pf.postfixSuffix();
      for (let i = 0; i < suffixes.length; i++) {
        const suf = suffixes[i];
        if (suf instanceof MemberAccessSuffixContext && typeArgs.length === 0) {
          name.push(suf.DOT_NAME().getText().slice(1));
        } else if (suf instanceof TypeArgsSuffixContext && i === suffixes.length - 1) {
          typeArgs = this.lowerTypeArgs(suf.typeArgs());
        } else {
          throw new UnsupportedNodeError('UnsupportedTypeArgSuffix', this.span(suf));
        }
      }
      return { kind: 'NamedType', name, typeArgs, span: this.span(pf) };
    }
    throw new UnsupportedNodeError('NonTypeInTypeArg', this.span(ctx));
  }

  // --------------------------------------------------------------------------
  // Expressions
  // --------------------------------------------------------------------------

  private tryUnwrapBareBlock(exprCtx: ExprContext): BlockContext | null {
    const opChain = exprCtx.operatorChain();
    if (!opChain) return null;
    const segs = opChain.chainSegment();
    if (segs.length !== 1) return null;
    const seg = segs[0];
    if (seg.operatorToken().length > 0 || seg.chainSeparator().length > 0) return null;
    const jcs = seg.juxtaChain();
    if (jcs.length !== 1) return null;
    const pfs = jcs[0].postfixExpr();
    if (pfs.length !== 1 || pfs[0].postfixSuffix().length > 0) return null;
    const prim = pfs[0].primaryExpr();
    if (prim instanceof BracePrimaryExprContext) {
      return prim.braceExpr().block();
    }
    return null;
  }

  private lowerExpr(ctx: ExprContext): Expr {
    const insp = ctx.inspectionExpr();
    if (insp) {
      if (!this.allowSurface) {
        throw new UnsupportedNodeError('InspectionExpr', this.span(insp));
      }
      return this.lowerInspectionExpr(insp);
    }
    const opChain = ctx.operatorChain();
    if (!opChain) {
      throw new UnsupportedNodeError(ctx.constructor.name, this.span(ctx));
    }
    return this.lowerOperatorChain(opChain);
  }

  private lowerOperatorChain(ctx: OperatorChainContext): Expr {
    if (this.hooks?.elaborateOperatorChain) {
      return this.hooks.elaborateOperatorChain(ctx, this.helpers);
    }
    if (this.allowSurface) {
      return this.lowerSurfaceOperatorChain(ctx);
    }
    const segs = ctx.chainSegment();
    if (segs.length > 1) {
      throw new UnsupportedNodeError('BacktickChain', this.span(ctx));
    }
    const seg = segs[0];
    if (seg.operatorToken().length > 0 || seg.chainSeparator().length > 0) {
      throw new UnsupportedNodeError('OperatorChain', this.span(seg));
    }
    return this.lowerJuxtaChain(seg.juxtaChain(0)!);
  }

  private lowerJuxtaChain(jc: JuxtaChainContext): Expr {
    const postfixes = jc.postfixExpr();

    // O1: Empty/object tuple form `Tuple<T>{,}` (or `Tuple{,}`) parses in Pass 1
    // as a 2-element juxtaChain: [Tuple(<T>)?, EmptyListLiteral].
    if (postfixes.length === 2) {
      const emptyTuple = this.tryLowerEmptyTupleForm(postfixes[0], postfixes[1]);
      if (emptyTuple) return emptyTuple;
    }

    if (postfixes.length > 1) {
      if (!this.allowSurface) {
        throw new UnsupportedNodeError('JuxtaChain', this.span(jc));
      }
      const factors = postfixes.map((pf) => this.lowerPostfixExpr(pf));
      const node: JuxtaChain = {
        kind: 'JuxtaChain',
        factors,
        span: this.span(jc),
      };
      return node;
    }
    return this.lowerPostfixExpr(postfixes[0]);
  }

  private tryLowerEmptyTupleForm(
    head: PostfixExprContext,
    tail: PostfixExprContext,
  ): Expr | null {
    const headPrim = head.primaryExpr();
    if (!(headPrim instanceof IdentExprContext) || headPrim.IDENT().getText() !== 'Tuple') {
      return null;
    }
    const headSuffixes = head.postfixSuffix();
    let typeArgs: TypeArg[] = [];
    if (headSuffixes.length === 1 && headSuffixes[0] instanceof TypeArgsSuffixContext) {
      typeArgs = this.lowerTypeArgs(headSuffixes[0].typeArgs());
    } else if (headSuffixes.length > 0) {
      return null;
    }

    const tailPrim = tail.primaryExpr();
    if (!(tailPrim instanceof BracePrimaryExprContext)) return null;
    const listLit = tailPrim.braceExpr().listLiteral();
    if (!(listLit instanceof EmptyListLiteralContext)) return null;

    let expr: Expr = {
      kind: 'TupleExpr',
      typeArgs,
      elements: [],
      isEmptyForm: true,
      span: mergeSpans(this.span(head), this.span(tailPrim)),
    };

    // Apply any trailing suffixes attached to the `{,}` (e.g. Tuple<Int64>{,}.size)
    return this.applyPostfixSuffixes(expr, tail.postfixSuffix());
  }

  private lowerPostfixExpr(ctx: PostfixExprContext): Expr {
    const prim = ctx.primaryExpr();
    const suffixes = ctx.postfixSuffix();

    // O1: `Tuple{a, b, c}` or `Tuple<T>{a, b, c}`
    if (prim instanceof IdentExprContext && prim.IDENT().getText() === 'Tuple') {
      let idx = 0;
      let typeArgs: TypeArg[] = [];
      if (idx < suffixes.length && suffixes[idx] instanceof TypeArgsSuffixContext) {
        typeArgs = this.lowerTypeArgs((suffixes[idx] as TypeArgsSuffixContext).typeArgs());
        idx++;
      }
      if (idx < suffixes.length && suffixes[idx] instanceof CallArgsSuffixContext) {
        const callSuf = suffixes[idx] as CallArgsSuffixContext;
        const rawArgs = this.lowerCallArgs(callSuf.callArgs());
        const elements: Expr[] = [];
        for (const arg of rawArgs) {
          if (arg.kind === 'NamedArg') {
            throw new UnsupportedNodeError('NamedTupleArgument', arg.span, arg.name);
          }
          elements.push(arg.value);
        }
        const tupleNode: TupleExpr = {
          kind: 'TupleExpr',
          typeArgs,
          elements,
          isEmptyForm: false,
          span: mergeSpans(this.span(prim), this.span(callSuf)),
        };
        return this.applyPostfixSuffixes(tupleNode, suffixes.slice(idx + 1));
      }
    }

    const base = this.lowerPrimaryExpr(prim);
    return this.applyPostfixSuffixes(base, suffixes);
  }

  private applyPostfixSuffixes(
    base: Expr,
    suffixes: PostfixSuffixContext[],
  ): Expr {
    let current = base;
    for (let i = 0; i < suffixes.length; i++) {
      const suf = suffixes[i];
      if (suf instanceof MemberAccessSuffixContext) {
        current = {
          kind: 'MemberAccess',
          receiver: current,
          member: suf.DOT_NAME().getText().slice(1),
          span: mergeSpans(current.span, this.span(suf)),
        };
      } else if (suf instanceof IndexAccessSuffixContext) {
        const indices = suf.indexSuffix().expr().map((e) => this.lowerExpr(e));
        current = {
          kind: 'IndexExpr',
          receiver: current,
          indices,
          span: mergeSpans(current.span, this.span(suf)),
        };
      } else if (suf instanceof CallArgsSuffixContext) {
        const call: CallExpr = {
          kind: 'CallExpr',
          callee: current,
          typeArgs: [],
          args: this.lowerCallArgs(suf.callArgs()),
          span: mergeSpans(current.span, this.span(suf)),
        };
        current = call;
      } else if (suf instanceof TypeArgsSuffixContext) {
        const next = suffixes[i + 1];
        if (next instanceof CallArgsSuffixContext) {
          const call: CallExpr = {
            kind: 'CallExpr',
            callee: current,
            typeArgs: this.lowerTypeArgs(suf.typeArgs()),
            args: this.lowerCallArgs(next.callArgs()),
            span: mergeSpans(current.span, this.span(next)),
          };
          current = call;
          i++; // consumed CallArgsSuffix
        } else {
          throw new UnsupportedNodeError('InstantiateExpr', this.span(suf));
        }
      } else if (suf instanceof ScriptAttachmentSuffixContext && this.allowSurface) {
        const att = suf.attachment();
        const attSpan = this.span(suf);
        const fullSpan = mergeSpans(current.span, attSpan);
        if (att instanceof SubscriptAttachmentContext) {
          const argList = att.argList();
          const sub: SubscriptExpr = {
            kind: 'SubscriptExpr',
            base: current,
            args: argList ? argList.callArg().map((a) => this.lowerCallArg(a)) : [],
            span: fullSpan,
          };
          current = sub;
        } else if (att instanceof SuperscriptAttachmentContext) {
          const argList = att.argList();
          const sup: SuperscriptExpr = {
            kind: 'SuperscriptExpr',
            base: current,
            args: argList ? argList.callArg().map((a) => this.lowerCallArg(a)) : [],
            span: fullSpan,
          };
          current = sup;
        } else {
          throw new UnsupportedNodeError(att.constructor.name, attSpan);
        }
      } else {
        throw new UnsupportedNodeError(suf.constructor.name, this.span(suf));
      }
    }
    return current;
  }

  private lowerCallArgs(ctx: CallArgsContext): CallArg[] {
    const list = ctx.argList();
    if (!list) return [];
    return list.callArg().map((arg) => this.lowerCallArg(arg));
  }

  private lowerCallArg(ctx: CallArgContext): CallArg {
    if (ctx instanceof NamedArgumentContext) {
      return {
        kind: 'NamedArg',
        name: ctx.IDENT().getText(),
        value: this.lowerExpr(ctx.expr()),
        span: this.span(ctx),
      };
    }
    if (ctx instanceof PositionalArgumentContext) {
      return {
        kind: 'PositionalArg',
        value: this.lowerExpr(ctx.expr()),
        span: this.span(ctx),
      };
    }
    throw new UnsupportedNodeError(ctx.constructor.name, this.span(ctx));
  }

  private lowerPrimaryExpr(ctx: PrimaryExprContext): Expr {
    if (ctx instanceof LiteralExprContext) {
      return this.lowerLiteral(ctx.literal());
    }
    if (ctx instanceof IdentExprContext) {
      return {
        kind: 'Ident',
        name: ctx.IDENT().getText(),
        span: this.span(ctx),
      };
    }
    if (ctx instanceof ParenExprContext) {
      // Ch. 34.2: parentheses are transparent.
      return this.lowerExpr(ctx.expr());
    }
    if (ctx instanceof AnonymousFuncPrimaryExprContext) {
      return this.lowerAnonymousFunc(ctx.anonymousFuncExpr());
    }
    if (ctx instanceof DoBlockPrimaryExprContext) {
      return this.lowerBlockExpr(ctx.doBlockExpr().block());
    }
    if (ctx instanceof BracePrimaryExprContext) {
      const blk = ctx.braceExpr().block();
      if (blk) {
        return this.lowerBlockExpr(blk);
      }
      throw new UnsupportedNodeError('ListLiteral', this.span(ctx));
    }
    if (ctx instanceof IfPrimaryExprContext) {
      return this.lowerIfExpr(ctx.ifExpr());
    }
    if (ctx instanceof WhenPrimaryExprContext) {
      return this.lowerWhenExpr(ctx.whenExpr());
    }
    if (ctx instanceof TryPrimaryExprContext && this.allowTry) {
      return this.lowerTryExpr(ctx.tryExpr());
    }
    if (ctx instanceof QuotePrimaryExprContext && this.allowSurface) {
      return this.lowerQuoteExpr(ctx.quoteExpr());
    }
    if (ctx instanceof SplicePrimaryExprContext && this.allowSurface) {
      return this.lowerSpliceExpr(ctx.spliceExpr());
    }
    if (ctx instanceof CircumfixPrimaryExprContext && this.allowSurface) {
      return this.lowerCircumfixExpr(ctx.circumfixExpr());
    }
    if (ctx instanceof MacroSymExprContext && this.allowSurface) {
      const node: MacroSymExpr = {
        kind: 'MacroSymExpr',
        name: ctx.MACRO_SYM().getText(),
        span: this.span(ctx),
      };
      return node;
    }
    if (ctx instanceof PipePlaceholderExprContext && this.hooks?.lowerPipePlaceholder) {
      return this.hooks.lowerPipePlaceholder(ctx, this.span(ctx));
    }
    throw new UnsupportedNodeError(ctx.constructor.name, this.span(ctx));
  }


  private lowerTryExpr(ctx: TryExprContext): TryExpr {
    const body = this.lowerBlockExpr(ctx.block());
    const catches: CatchClause[] = ctx.catchClause().map((c) => {
      const binderText = c.binderName().getText();
      const binder = binderText === '_' ? null : binderText;
      const errorType = this.lowerTypeExpr(c.typeExpr());
      this.pushScope(binder ? [binder] : []);
      try {
        return {
          kind: 'CatchClause',
          binder,
          errorType,
          body: this.lowerBlockExpr(c.block()),
          span: this.span(c),
        };
      } finally {
        this.popScope();
      }
    });
    const finCtx = ctx.finallyClause();
    const finallyBlock = finCtx ? this.lowerBlockExpr(finCtx.block()) : null;
    return {
      kind: 'TryExpr',
      body,
      catches,
      finallyBlock,
      span: this.span(ctx),
    };
  }

  private lowerAnonymousFunc(ctx: AnonymousFuncExprContext): LambdaExpr {
    const params = ctx.namedParam().map((p) => this.lowerNamedParam(p));
    const returnType = this.lowerTypeExpr(ctx.typeExpr());
    this.pushScope(params.map((p) => p.name).filter((n): n is string => n !== null && n !== '_'));
    try {
      return {
        kind: 'LambdaExpr',
        params,
        returnType,
        body: this.lowerBlockExpr(ctx.block()),
        span: this.span(ctx),
      };
    } finally {
      this.popScope();
    }
  }

  private lowerBlockExpr(ctx: BlockContext): BlockExpr {
    this.pushScope();
    const rawStmts: Stmt[] = [];
    try {
      for (const s of ctx.statement()) {
        const lowered = this.lowerStatement(s, 'expr-block');
        if (lowered.kind === 'PackageMarker') {
          throw new UnsupportedNodeError('NestedPackageStatement', this.span(s));
        }
        if (lowered.kind === 'ValBind' || lowered.kind === 'MutBind') {
          this.declareInCurrentScope(lowered.name);
        } else if (lowered.kind === 'MultiBind') {
          for (const n of lowered.names) this.declareInCurrentScope(n);
        } else if (lowered.kind === 'DeclStmt') {
          const d = lowered.decl;
          if (d.kind === 'DefDecl' || d.kind === 'ContextDecl' || d.kind === 'SealedDecl') {
            this.declareInCurrentScope(d.name);
          } else if (d.kind === 'AbstractDecl') {
            for (const n of d.names) this.declareInCurrentScope(n);
          }
        }
        rawStmts.push(lowered);
      }
    } finally {
      this.popScope();
    }

    const blockSpan = this.span(ctx);
    let result: Expr;
    if (rawStmts.length > 0 && rawStmts[rawStmts.length - 1].kind === 'ExprStmt') {
      const last = rawStmts.pop() as { kind: 'ExprStmt'; expr: Expr };
      result = last.expr;
    } else {
      const unit: UnitLit = { kind: 'UnitLit', span: blockSpan };
      result = unit;
    }

    return {
      kind: 'BlockExpr',
      stmts: rawStmts,
      result,
      span: blockSpan,
    };
  }

  private lowerIfExpr(ctx: IfExprContext): IfExpr {
    const span = this.span(ctx);
    const cond = this.lowerExpr(ctx.expr());
    const thenBranch = this.lowerBlockExpr(ctx.block(0)!);
    let elseBranch: IfExpr | BlockExpr | UnitLit;
    if (ctx.ELSE()) {
      const elseIf = ctx.ifExpr();
      if (elseIf) {
        elseBranch = this.lowerIfExpr(elseIf);
      } else {
        elseBranch = this.lowerBlockExpr(ctx.block(1)!);
      }
    } else {
      // Ch. 34.2: a missing `else` is UnitLit.
      elseBranch = { kind: 'UnitLit', span };
    }
    return {
      kind: 'IfExpr',
      cond,
      thenBranch,
      elseBranch,
      span,
    };
  }

  private lowerWhenExpr(ctx: WhenExprContext): WhenExpr {
    const scrutineeCtx = ctx.expr();
    return {
      kind: 'WhenExpr',
      scrutinee: scrutineeCtx ? this.lowerExpr(scrutineeCtx) : null,
      branches: ctx.whenBranch().map((b) => this.lowerWhenBranch(b)),
      span: this.span(ctx),
    };
  }

  private lowerWhenBranch(ctx: WhenBranchContext): WhenBranch {
    const span = this.span(ctx);
    const isElse = ctx.ELSE() !== null;
    const patterns: Pattern[] = isElse
      ? [{ kind: 'WildPat', span: this.tokenSpan(ctx.ELSE()!.symbol) }]
      : ctx.pattern().map((p) => this.lowerPattern(p));

    const hasGuard = ctx.IF() !== null;
    const exprs = ctx.expr();
    const guard = hasGuard ? this.lowerExpr(exprs[0]) : null;
    const blk = ctx.block();
    const body = blk
      ? this.lowerBlockExpr(blk)
      : this.lowerExpr(hasGuard ? exprs[1] : exprs[0]);

    return {
      kind: 'WhenBranch',
      patterns,
      guard,
      body,
      isElse,
      span,
    };
  }

  private lowerPattern(ctx: PatternContext): Pattern {
    const span = this.span(ctx);
    if (ctx instanceof WildcardPatternContext) {
      return { kind: 'WildPat', span };
    }
    if (ctx instanceof TypeTestPatternContext) {
      return {
        kind: 'TypeTestPat',
        target: this.lowerTypeExpr(ctx.typeExpr()),
        span,
      };
    }
    if (ctx instanceof RangeTestPatternContext) {
      return {
        kind: 'RangePat',
        collection: this.lowerExpr(ctx.expr()),
        span,
      };
    }
    if (ctx instanceof DestructurePatternContext) {
      const pl = ctx.patternList();
      return {
        kind: 'DestructPat',
        ctor: this.lowerQualifiedName(ctx.qualifiedName()),
        subpats: pl ? pl.pattern().map((p) => this.lowerPattern(p)) : [],
        span,
      };
    }
    if (ctx instanceof LiteralPatternContext) {
      return {
        kind: 'LitPat',
        literal: this.lowerLiteral(ctx.literal()),
        span,
      };
    }
    if (ctx instanceof BinderOrConstPatternContext) {
      return {
        kind: 'BinderOrConstPat',
        name: ctx.IDENT().getText(),
        span,
      };
    }
    if (ctx instanceof ExprPatternContext) {
      return {
        kind: 'ExprPat',
        expr: this.lowerExpr(ctx.expr()),
        span,
      };
    }
    throw new UnsupportedNodeError(ctx.constructor.name, span);
  }

  // --------------------------------------------------------------------------
  // Milestone M7: Notation, Inspection, Circumfix, Scripts & Quotation
  // --------------------------------------------------------------------------

  private lowerNotationDecl(
    ctx: NotationDeclarationContext,
    annotations: Annotation[],
  ): NotationDecl {
    const span = this.span(ctx);
    const isLocal = ctx.LOCAL() !== null;
    const gpCtx = ctx.genericParams();
    const genericParams = gpCtx ? this.lowerGenericParams(gpCtx) : [];

    // [PATL-DECL-001..002]: Extract explicit metavariables and syntactic categories.
    interface ExplicitMetaSpec {
      readonly name: string;
      readonly category: NotationCategory;
      readonly typeConstraints: TypeExpr[];
      readonly propertyConstraints: TypeExpr[];
      readonly rawConstraints: Constraint[];
      readonly span: SourceSpan;
    }
    const explicitSpecs = new Map<string, ExplicitMetaSpec>();

    for (const gp of genericParams) {
      let category: NotationCategory | null = null;
      const typeConstraints: TypeExpr[] = [];
      const propertyConstraints: TypeExpr[] = [];

      for (const c of gp.constraints) {
        if (c.op === ':') {
          for (const ty of c.types) {
            if (
              ty.kind === 'NamedType' &&
              ty.typeArgs.length === 0 &&
              ty.name.length === 1 &&
              NOTATION_CATEGORIES.has(ty.name[0])
            ) {
              const cat = ty.name[0] as NotationCategory;
              if (category !== null && category !== cat) {
                throw new DeduktDiagnosticError(
                  'E5011',
                  ty.span,
                  `conflicting syntactic categories '${category}' and '${cat}' on metavariable '${gp.names.join(', ')}'`,
                );
              }
              category = cat;
            } else {
              typeConstraints.push(ty);
            }
          }
        } else if (c.op === '::') {
          propertyConstraints.push(...c.types);
        }
      }

      const resolvedCategory: NotationCategory = category ?? 'Term';
      for (const name of gp.names) {
        if (explicitSpecs.has(name)) {
          throw new DeduktDiagnosticError(
            'E3001',
            gp.span,
            `duplicate notation metavariable '${name}'`,
          );
        }
        explicitSpecs.set(name, {
          name,
          category: resolvedCategory,
          typeConstraints,
          propertyConstraints,
          rawConstraints: gp.constraints,
          span: gp.span,
        });
      }
    }

    // Lower canonical target (left of '=') and surface pattern (right of '=').
    // Surface pattern is ALWAYS lowered as a surface tree (never Core-elaborated).
    const target = this.lowerPostfixExpr(ctx.postfixExpr());
    const pattern = this.lowerSurfaceOperatorChain(ctx.operatorChain());
    const guardCtx = ctx.expr();
    const guard = guardCtx ? this.lowerExpr(guardCtx) : null;

    // Collect identifier occurrences in pattern and target.
    const patternCounts = new Map<string, number>();
    const patternFirstSpans = new Map<string, SourceSpan>();
    collectIdentOccurrences(pattern, patternCounts, patternFirstSpans, new Set());

    const targetCounts = new Map<string, number>();
    const targetFirstSpans = new Map<string, SourceSpan>();
    collectIdentOccurrences(target, targetCounts, targetFirstSpans, new Set());

    // [PATL-DECL-001]: Metavariables = explicit generic params + unbound pattern idents.
    const metavars: NotationMetavar[] = [];
    const patternConstants: string[] = [];

    for (const spec of explicitSpecs.values()) {
      const targetOccurrences = targetCounts.get(spec.name) ?? 0;
      const patternOccurrences = patternCounts.get(spec.name) ?? 0;
      metavars.push({
        kind: 'NotationMetavar',
        name: spec.name,
        source: 'explicit',
        category: spec.category,
        typeConstraints: spec.typeConstraints,
        propertyConstraints: spec.propertyConstraints,
        rawConstraints: spec.rawConstraints,
        targetOccurrences,
        patternOccurrences,
        span: spec.span,
      });
    }

    for (const [identName, count] of patternCounts.entries()) {
      if (explicitSpecs.has(identName)) continue;
      if (this.isNameInScope(identName)) {
        patternConstants.push(identName);
      } else {
        const targetOccurrences = targetCounts.get(identName) ?? 0;
        metavars.push({
          kind: 'NotationMetavar',
          name: identName,
          source: 'implicit',
          category: 'Term',
          typeConstraints: [],
          propertyConstraints: [],
          rawConstraints: [],
          targetOccurrences,
          patternOccurrences: count,
          span: patternFirstSpans.get(identName) ?? span,
        });
      }
    }

    // [PATL-DECL-003]: Each metavariable MUST occur exactly once in the target
    // and at least once in the surface pattern (E5010).
    for (const mv of metavars) {
      if (mv.patternOccurrences < 1) {
        throw new DeduktDiagnosticError(
          'E5010',
          mv.span,
          `metavariable '${mv.name}' must occur at least once in the notation surface pattern`,
        );
      }
      if (mv.targetOccurrences === 0) {
        throw new DeduktDiagnosticError(
          'E5010',
          mv.span,
          `metavariable '${mv.name}' does not occur in the notation target`,
        );
      }
      if (mv.targetOccurrences > 1) {
        throw new DeduktDiagnosticError(
          'E5010',
          mv.span,
          `metavariable '${mv.name}' occurs ${mv.targetOccurrences} times in the notation target (must occur exactly once)`,
        );
      }
    }

    return {
      kind: 'NotationDecl',
      isLocal,
      genericParams,
      metavars,
      patternConstants,
      target,
      pattern,
      guard,
      annotations,
      span,
    };
  }

  private lowerInspectionExpr(ctx: InspectionExprContext): InspectionExpr {
    const operator = this.lowerOperatorToken(ctx.operatorToken());
    const level = ctx.DOUBLE_QUESTION() ? 'detail' : 'summary';
    return {
      kind: 'InspectionExpr',
      operator,
      level,
      span: this.span(ctx),
    };
  }

  private lowerOperatorToken(ctx: OperatorTokenContext): OperatorTokenNode {
    const macroSym = ctx.MACRO_SYM();
    if (macroSym) {
      return {
        kind: 'OperatorToken',
        text: macroSym.getText(),
        isMacroSym: true,
        attachments: ctx.attachment().map((a) => this.lowerScriptAttachment(a)),
        span: this.span(ctx),
      };
    }
    const sym = ctx.SYMBOL();
    if (sym) {
      return {
        kind: 'OperatorToken',
        text: sym.getText(),
        isMacroSym: false,
        attachments: ctx.attachment().map((a) => this.lowerScriptAttachment(a)),
        span: this.span(ctx),
      };
    }
    return {
      kind: 'OperatorToken',
      text: ctx.getText(),
      isMacroSym: false,
      attachments: [],
      span: this.span(ctx),
    };
  }

  private lowerScriptAttachment(ctx: AttachmentContext): ScriptAttachment {
    const span = this.span(ctx);
    if (ctx instanceof SubscriptAttachmentContext) {
      const argList = ctx.argList();
      return {
        kind: 'ScriptAttachment',
        script: 'Subscript',
        args: argList ? argList.callArg().map((a) => this.lowerCallArg(a)) : [],
        span,
      };
    }
    if (ctx instanceof SuperscriptAttachmentContext) {
      const argList = ctx.argList();
      return {
        kind: 'ScriptAttachment',
        script: 'Superscript',
        args: argList ? argList.callArg().map((a) => this.lowerCallArg(a)) : [],
        span,
      };
    }
    throw new UnsupportedNodeError(ctx.constructor.name, span);
  }

  private lowerSurfaceOperatorChain(ctx: OperatorChainContext): Expr {
    const segs = ctx.chainSegment();
    if (segs.length === 1) {
      const seg = segs[0];
      if (seg.operatorToken().length === 0 && seg.chainSeparator().length === 0) {
        return this.lowerJuxtaChain(seg.juxtaChain(0)!);
      }
    }
    const segments = segs.map((s) => this.lowerSurfaceChainSegment(s));
    const node: SurfaceOpChain = {
      kind: 'SurfaceOpChain',
      segments,
      span: this.span(ctx),
    };
    return node;
  }

  private lowerSurfaceChainSegment(ctx: ChainSegmentContext): SurfaceChainSegment {
    const leadingOps: OperatorTokenNode[] = [];
    const operands: Expr[] = [];
    const separators: SurfaceChainSeparator[] = [];
    const trailingOps: OperatorTokenNode[] = [];

    let seenOperand = false;
    for (const child of ctx.children ?? []) {
      if (child instanceof OperatorTokenContext) {
        const tok = this.lowerOperatorToken(child);
        if (!seenOperand) {
          leadingOps.push(tok);
        } else {
          trailingOps.push(tok);
        }
      } else if (child instanceof JuxtaChainContext) {
        seenOperand = true;
        operands.push(this.lowerJuxtaChain(child));
      } else if (child instanceof ChainSeparatorContext) {
        separators.push(this.lowerSurfaceChainSeparator(child));
      }
    }

    return {
      kind: 'SurfaceChainSegment',
      leadingOps,
      operands,
      separators,
      trailingOps,
      span: this.span(ctx),
    };
  }

  private lowerSurfaceChainSeparator(ctx: ChainSeparatorContext): SurfaceChainSeparator {
    const span = this.span(ctx);
    if (ctx.IS()) {
      return {
        kind: 'IsSep',
        targetType: this.lowerTypeExpr(ctx.typeExpr()!),
        span,
      };
    }
    if (ctx.IN()) {
      return { kind: 'InSep', span };
    }
    return {
      kind: 'OpSep',
      operators: ctx.operatorToken().map((t) => this.lowerOperatorToken(t)),
      span,
    };
  }

  private lowerCircumfixExpr(ctx: CircumfixExprContext): CircumfixExpr {
    const span = this.span(ctx);
    if (ctx instanceof BarCircumfixContext) {
      return {
        kind: 'CircumfixExpr',
        delimiter: 'Bar',
        openToken: '|',
        closeToken: '|',
        args: [this.lowerExpr(ctx.expr())],
        span,
      };
    }
    if (ctx instanceof NormCircumfixContext) {
      return {
        kind: 'CircumfixExpr',
        delimiter: 'Norm',
        openToken: '‖',
        closeToken: '‖',
        args: [this.lowerExpr(ctx.expr())],
        span,
      };
    }
    if (ctx instanceof AngleCircumfixContext) {
      return {
        kind: 'CircumfixExpr',
        delimiter: 'Angle',
        openToken: '⟨',
        closeToken: '⟩',
        args: ctx.expr().map((e) => this.lowerExpr(e)),
        span,
      };
    }
    throw new UnsupportedNodeError(ctx.constructor.name, span);
  }

  private lowerQuoteExpr(ctx: QuoteExprContext): QuoteExpr {
    return {
      kind: 'QuoteExpr',
      inner: this.lowerExpr(ctx.expr()),
      span: this.span(ctx),
    };
  }

  private lowerSpliceExpr(ctx: SpliceExprContext): SpliceExpr {
    return {
      kind: 'SpliceExpr',
      metaExpr: this.lowerExpr(ctx.expr()),
      span: this.span(ctx),
    };
  }

  // --------------------------------------------------------------------------
  // Literals (Ch. 34.2 + [TYPE-LIT-002])
  // --------------------------------------------------------------------------

  private lowerLiteral(ctx: LiteralContext): LiteralExpr {
    const span = this.span(ctx);
    const raw = ctx.getText();

    if (ctx.TRUE()) {
      return { kind: 'BoolLit', value: true, span };
    }
    if (ctx.FALSE()) {
      return { kind: 'BoolLit', value: false, span };
    }
    if (ctx.INT_LITERAL()) {
      return this.parseIntLiteral(raw, 10, span);
    }
    if (ctx.HEX_LITERAL()) {
      return this.parseIntLiteral(raw, 16, span);
    }
    if (ctx.OCT_LITERAL()) {
      return this.parseIntLiteral(raw, 8, span);
    }
    if (ctx.BIN_LITERAL()) {
      return this.parseIntLiteral(raw, 2, span);
    }
    if (ctx.FLOAT_LITERAL()) {
      return this.parseFloatLiteral(raw, span);
    }
    if (ctx.CHAR_LITERAL()) {
      const unescaped = unescapeLiteralBody(raw.slice(1, -1));
      const scalar = unescaped.codePointAt(0);
      if (scalar === undefined) {
        throw new UnsupportedNodeError('EmptyCharLiteral', span, raw);
      }
      return { kind: 'CharLit', raw, scalar, span };
    }
    if (ctx.STRING_LITERAL()) {
      return {
        kind: 'StringLit',
        raw,
        value: unescapeLiteralBody(raw.slice(1, -1)),
        multiline: false,
        span,
      };
    }
    if (ctx.MULTILINE_STRING()) {
      return {
        kind: 'StringLit',
        raw,
        value: raw.slice(3, -3),
        multiline: true,
        span,
      };
    }

    throw new UnsupportedNodeError('Literal', span, raw);
  }

  private parseIntLiteral(
    raw: string,
    radix: 2 | 8 | 10 | 16,
    span: SourceSpan,
  ): IntLit {
    const suffixMatch = raw.match(/(i32|i64|u32|u64|[uU][lL]|[lL]|n)$/);
    const suffix = suffixMatch ? suffixMatch[1] : null;
    const body = (suffix ? raw.slice(0, -suffix.length) : raw).replace(/_/g, '');
    return {
      kind: 'IntLit',
      raw,
      value: BigInt(body),
      radix,
      suffix,
      span,
    };
  }

  private parseFloatLiteral(raw: string, span: SourceSpan): FloatLit {
    const suffixMatch = raw.match(/(f32|f64|[fF])$/);
    const suffix = suffixMatch ? suffixMatch[1] : null;
    const body = (suffix ? raw.slice(0, -suffix.length) : raw).replace(/_/g, '');
    return {
      kind: 'FloatLit',
      raw,
      value: Number(body),
      suffix,
      // [TYPE-LIT-002]: preserve exact decimal lexeme for unsuffixed literals.
      exactDecimalLexeme: suffix === null ? body : null,
      span,
    };
  }
}
