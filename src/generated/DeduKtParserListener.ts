// Generated from spec/DeduKtParser.g4 by ANTLR 4.13.1

import { ErrorNode, ParseTreeListener, ParserRuleContext, TerminalNode } from "antlr4ng";


import { DeduktFileContext } from "./DeduKtParser.js";
import { UnnamedContextContext } from "./DeduKtParser.js";
import { HeadedItemContext } from "./DeduKtParser.js";
import { PackageStatementContext } from "./DeduKtParser.js";
import { QualifiedNameContext } from "./DeduKtParser.js";
import { StatementContext } from "./DeduKtParser.js";
import { LocalBlockContext } from "./DeduKtParser.js";
import { LocalBlockItemContext } from "./DeduKtParser.js";
import { UsingStatementContext } from "./DeduKtParser.js";
import { NotationDeclarationContext } from "./DeduKtParser.js";
import { AxiomDeclarationContext } from "./DeduKtParser.js";
import { DefinitionStatementContext } from "./DeduKtParser.js";
import { AbstractDeclarationContext } from "./DeduKtParser.js";
import { MutationStatementContext } from "./DeduKtParser.js";
import { AssignableTargetContext } from "./DeduKtParser.js";
import { ReturnStatementContext } from "./DeduKtParser.js";
import { JumpStatementContext } from "./DeduKtParser.js";
import { ExpressionStatementContext } from "./DeduKtParser.js";
import { AnnotationContext } from "./DeduKtParser.js";
import { HeaderContext } from "./DeduKtParser.js";
import { HeaderWithConstraintContext } from "./DeduKtParser.js";
import { NameListContext } from "./DeduKtParser.js";
import { BinderNameContext } from "./DeduKtParser.js";
import { GenericParamsContext } from "./DeduKtParser.js";
import { GenericParamContext } from "./DeduKtParser.js";
import { VarianceModifierContext } from "./DeduKtParser.js";
import { ConstraintContext } from "./DeduKtParser.js";
import { ConstraintOpContext } from "./DeduKtParser.js";
import { ConstraintListContext } from "./DeduKtParser.js";
import { TypeExprContext } from "./DeduKtParser.js";
import { QuantifiedPropContext } from "./DeduKtParser.js";
import { DependentFunctionTypeContext } from "./DeduKtParser.js";
import { SimpleFunctionTypeContext } from "./DeduKtParser.js";
import { NonFunctionTypeContext } from "./DeduKtParser.js";
import { NamedParamContext } from "./DeduKtParser.js";
import { RelationTypeContext } from "./DeduKtParser.js";
import { RelationOpContext } from "./DeduKtParser.js";
import { SumTypeContext } from "./DeduKtParser.js";
import { ProductTypeContext } from "./DeduKtParser.js";
import { GroupedTypeContext } from "./DeduKtParser.js";
import { UnitTypeContext } from "./DeduKtParser.js";
import { NamedOrAppliedTypeContext } from "./DeduKtParser.js";
import { LiteralTypeIndexContext } from "./DeduKtParser.js";
import { StructuralContextTypeContext } from "./DeduKtParser.js";
import { TypeArgsContext } from "./DeduKtParser.js";
import { VarianceTypeArgContext } from "./DeduKtParser.js";
import { QuantifiedTypeArgContext } from "./DeduKtParser.js";
import { DependentArrowTypeArgContext } from "./DeduKtParser.js";
import { ProductTypeArgContext } from "./DeduKtParser.js";
import { EffectTypeArgContext } from "./DeduKtParser.js";
import { UnresolvedOrArrowArgContext } from "./DeduKtParser.js";
import { TypeArgExprContext } from "./DeduKtParser.js";
import { ExprContext } from "./DeduKtParser.js";
import { InspectionExprContext } from "./DeduKtParser.js";
import { OperatorChainContext } from "./DeduKtParser.js";
import { ChainSegmentContext } from "./DeduKtParser.js";
import { ChainSeparatorContext } from "./DeduKtParser.js";
import { JuxtaChainContext } from "./DeduKtParser.js";
import { OperatorTokenContext } from "./DeduKtParser.js";
import { PostfixExprContext } from "./DeduKtParser.js";
import { MemberAccessSuffixContext } from "./DeduKtParser.js";
import { TypeArgsSuffixContext } from "./DeduKtParser.js";
import { CallArgsSuffixContext } from "./DeduKtParser.js";
import { IndexAccessSuffixContext } from "./DeduKtParser.js";
import { ScriptAttachmentSuffixContext } from "./DeduKtParser.js";
import { SubscriptAttachmentContext } from "./DeduKtParser.js";
import { SuperscriptAttachmentContext } from "./DeduKtParser.js";
import { IndexSuffixContext } from "./DeduKtParser.js";
import { CallArgsContext } from "./DeduKtParser.js";
import { ArgListContext } from "./DeduKtParser.js";
import { NamedArgumentContext } from "./DeduKtParser.js";
import { PositionalArgumentContext } from "./DeduKtParser.js";
import { AnonymousFuncPrimaryExprContext } from "./DeduKtParser.js";
import { QuotePrimaryExprContext } from "./DeduKtParser.js";
import { SplicePrimaryExprContext } from "./DeduKtParser.js";
import { DoBlockPrimaryExprContext } from "./DeduKtParser.js";
import { CircumfixPrimaryExprContext } from "./DeduKtParser.js";
import { LiteralExprContext } from "./DeduKtParser.js";
import { IdentExprContext } from "./DeduKtParser.js";
import { PipePlaceholderExprContext } from "./DeduKtParser.js";
import { MacroSymExprContext } from "./DeduKtParser.js";
import { ParenExprContext } from "./DeduKtParser.js";
import { BracePrimaryExprContext } from "./DeduKtParser.js";
import { IfPrimaryExprContext } from "./DeduKtParser.js";
import { WhenPrimaryExprContext } from "./DeduKtParser.js";
import { TryPrimaryExprContext } from "./DeduKtParser.js";
import { AnonymousFuncExprContext } from "./DeduKtParser.js";
import { QuoteExprContext } from "./DeduKtParser.js";
import { SpliceExprContext } from "./DeduKtParser.js";
import { DoBlockExprContext } from "./DeduKtParser.js";
import { BarCircumfixContext } from "./DeduKtParser.js";
import { NormCircumfixContext } from "./DeduKtParser.js";
import { AngleCircumfixContext } from "./DeduKtParser.js";
import { BraceExprContext } from "./DeduKtParser.js";
import { BlockContext } from "./DeduKtParser.js";
import { EmptyListLiteralContext } from "./DeduKtParser.js";
import { NonEmptyListLiteralContext } from "./DeduKtParser.js";
import { IfExprContext } from "./DeduKtParser.js";
import { WhenExprContext } from "./DeduKtParser.js";
import { WhenBranchContext } from "./DeduKtParser.js";
import { WildcardPatternContext } from "./DeduKtParser.js";
import { TypeTestPatternContext } from "./DeduKtParser.js";
import { RangeTestPatternContext } from "./DeduKtParser.js";
import { DestructurePatternContext } from "./DeduKtParser.js";
import { LiteralPatternContext } from "./DeduKtParser.js";
import { BinderOrConstPatternContext } from "./DeduKtParser.js";
import { ExprPatternContext } from "./DeduKtParser.js";
import { PatternListContext } from "./DeduKtParser.js";
import { WhileLoopContext } from "./DeduKtParser.js";
import { ForLoopContext } from "./DeduKtParser.js";
import { TryExprContext } from "./DeduKtParser.js";
import { CatchClauseContext } from "./DeduKtParser.js";
import { FinallyClauseContext } from "./DeduKtParser.js";
import { LiteralContext } from "./DeduKtParser.js";


/**
 * This interface defines a complete listener for a parse tree produced by
 * `DeduKtParser`.
 */
export class DeduKtParserListener implements ParseTreeListener {
    /**
     * Enter a parse tree produced by `DeduKtParser.deduktFile`.
     * @param ctx the parse tree
     */
    enterDeduktFile?: (ctx: DeduktFileContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.deduktFile`.
     * @param ctx the parse tree
     */
    exitDeduktFile?: (ctx: DeduktFileContext) => void;
    /**
     * Enter a parse tree produced by the `UnnamedContext`
     * labeled alternative in `DeduKtParser.topItem`.
     * @param ctx the parse tree
     */
    enterUnnamedContext?: (ctx: UnnamedContextContext) => void;
    /**
     * Exit a parse tree produced by the `UnnamedContext`
     * labeled alternative in `DeduKtParser.topItem`.
     * @param ctx the parse tree
     */
    exitUnnamedContext?: (ctx: UnnamedContextContext) => void;
    /**
     * Enter a parse tree produced by the `HeadedItem`
     * labeled alternative in `DeduKtParser.topItem`.
     * @param ctx the parse tree
     */
    enterHeadedItem?: (ctx: HeadedItemContext) => void;
    /**
     * Exit a parse tree produced by the `HeadedItem`
     * labeled alternative in `DeduKtParser.topItem`.
     * @param ctx the parse tree
     */
    exitHeadedItem?: (ctx: HeadedItemContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.packageStatement`.
     * @param ctx the parse tree
     */
    enterPackageStatement?: (ctx: PackageStatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.packageStatement`.
     * @param ctx the parse tree
     */
    exitPackageStatement?: (ctx: PackageStatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.qualifiedName`.
     * @param ctx the parse tree
     */
    enterQualifiedName?: (ctx: QualifiedNameContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.qualifiedName`.
     * @param ctx the parse tree
     */
    exitQualifiedName?: (ctx: QualifiedNameContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.statement`.
     * @param ctx the parse tree
     */
    enterStatement?: (ctx: StatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.statement`.
     * @param ctx the parse tree
     */
    exitStatement?: (ctx: StatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.localBlock`.
     * @param ctx the parse tree
     */
    enterLocalBlock?: (ctx: LocalBlockContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.localBlock`.
     * @param ctx the parse tree
     */
    exitLocalBlock?: (ctx: LocalBlockContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.localBlockItem`.
     * @param ctx the parse tree
     */
    enterLocalBlockItem?: (ctx: LocalBlockItemContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.localBlockItem`.
     * @param ctx the parse tree
     */
    exitLocalBlockItem?: (ctx: LocalBlockItemContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.usingStatement`.
     * @param ctx the parse tree
     */
    enterUsingStatement?: (ctx: UsingStatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.usingStatement`.
     * @param ctx the parse tree
     */
    exitUsingStatement?: (ctx: UsingStatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.notationDeclaration`.
     * @param ctx the parse tree
     */
    enterNotationDeclaration?: (ctx: NotationDeclarationContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.notationDeclaration`.
     * @param ctx the parse tree
     */
    exitNotationDeclaration?: (ctx: NotationDeclarationContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.axiomDeclaration`.
     * @param ctx the parse tree
     */
    enterAxiomDeclaration?: (ctx: AxiomDeclarationContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.axiomDeclaration`.
     * @param ctx the parse tree
     */
    exitAxiomDeclaration?: (ctx: AxiomDeclarationContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.definitionStatement`.
     * @param ctx the parse tree
     */
    enterDefinitionStatement?: (ctx: DefinitionStatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.definitionStatement`.
     * @param ctx the parse tree
     */
    exitDefinitionStatement?: (ctx: DefinitionStatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.abstractDeclaration`.
     * @param ctx the parse tree
     */
    enterAbstractDeclaration?: (ctx: AbstractDeclarationContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.abstractDeclaration`.
     * @param ctx the parse tree
     */
    exitAbstractDeclaration?: (ctx: AbstractDeclarationContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.mutationStatement`.
     * @param ctx the parse tree
     */
    enterMutationStatement?: (ctx: MutationStatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.mutationStatement`.
     * @param ctx the parse tree
     */
    exitMutationStatement?: (ctx: MutationStatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.assignableTarget`.
     * @param ctx the parse tree
     */
    enterAssignableTarget?: (ctx: AssignableTargetContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.assignableTarget`.
     * @param ctx the parse tree
     */
    exitAssignableTarget?: (ctx: AssignableTargetContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.returnStatement`.
     * @param ctx the parse tree
     */
    enterReturnStatement?: (ctx: ReturnStatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.returnStatement`.
     * @param ctx the parse tree
     */
    exitReturnStatement?: (ctx: ReturnStatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.jumpStatement`.
     * @param ctx the parse tree
     */
    enterJumpStatement?: (ctx: JumpStatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.jumpStatement`.
     * @param ctx the parse tree
     */
    exitJumpStatement?: (ctx: JumpStatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.expressionStatement`.
     * @param ctx the parse tree
     */
    enterExpressionStatement?: (ctx: ExpressionStatementContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.expressionStatement`.
     * @param ctx the parse tree
     */
    exitExpressionStatement?: (ctx: ExpressionStatementContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.annotation`.
     * @param ctx the parse tree
     */
    enterAnnotation?: (ctx: AnnotationContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.annotation`.
     * @param ctx the parse tree
     */
    exitAnnotation?: (ctx: AnnotationContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.header`.
     * @param ctx the parse tree
     */
    enterHeader?: (ctx: HeaderContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.header`.
     * @param ctx the parse tree
     */
    exitHeader?: (ctx: HeaderContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.headerWithConstraint`.
     * @param ctx the parse tree
     */
    enterHeaderWithConstraint?: (ctx: HeaderWithConstraintContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.headerWithConstraint`.
     * @param ctx the parse tree
     */
    exitHeaderWithConstraint?: (ctx: HeaderWithConstraintContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.nameList`.
     * @param ctx the parse tree
     */
    enterNameList?: (ctx: NameListContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.nameList`.
     * @param ctx the parse tree
     */
    exitNameList?: (ctx: NameListContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.binderName`.
     * @param ctx the parse tree
     */
    enterBinderName?: (ctx: BinderNameContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.binderName`.
     * @param ctx the parse tree
     */
    exitBinderName?: (ctx: BinderNameContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.genericParams`.
     * @param ctx the parse tree
     */
    enterGenericParams?: (ctx: GenericParamsContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.genericParams`.
     * @param ctx the parse tree
     */
    exitGenericParams?: (ctx: GenericParamsContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.genericParam`.
     * @param ctx the parse tree
     */
    enterGenericParam?: (ctx: GenericParamContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.genericParam`.
     * @param ctx the parse tree
     */
    exitGenericParam?: (ctx: GenericParamContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.varianceModifier`.
     * @param ctx the parse tree
     */
    enterVarianceModifier?: (ctx: VarianceModifierContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.varianceModifier`.
     * @param ctx the parse tree
     */
    exitVarianceModifier?: (ctx: VarianceModifierContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.constraint`.
     * @param ctx the parse tree
     */
    enterConstraint?: (ctx: ConstraintContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.constraint`.
     * @param ctx the parse tree
     */
    exitConstraint?: (ctx: ConstraintContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.constraintOp`.
     * @param ctx the parse tree
     */
    enterConstraintOp?: (ctx: ConstraintOpContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.constraintOp`.
     * @param ctx the parse tree
     */
    exitConstraintOp?: (ctx: ConstraintOpContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.constraintList`.
     * @param ctx the parse tree
     */
    enterConstraintList?: (ctx: ConstraintListContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.constraintList`.
     * @param ctx the parse tree
     */
    exitConstraintList?: (ctx: ConstraintListContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.typeExpr`.
     * @param ctx the parse tree
     */
    enterTypeExpr?: (ctx: TypeExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.typeExpr`.
     * @param ctx the parse tree
     */
    exitTypeExpr?: (ctx: TypeExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.quantifiedProp`.
     * @param ctx the parse tree
     */
    enterQuantifiedProp?: (ctx: QuantifiedPropContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.quantifiedProp`.
     * @param ctx the parse tree
     */
    exitQuantifiedProp?: (ctx: QuantifiedPropContext) => void;
    /**
     * Enter a parse tree produced by the `DependentFunctionType`
     * labeled alternative in `DeduKtParser.functionType`.
     * @param ctx the parse tree
     */
    enterDependentFunctionType?: (ctx: DependentFunctionTypeContext) => void;
    /**
     * Exit a parse tree produced by the `DependentFunctionType`
     * labeled alternative in `DeduKtParser.functionType`.
     * @param ctx the parse tree
     */
    exitDependentFunctionType?: (ctx: DependentFunctionTypeContext) => void;
    /**
     * Enter a parse tree produced by the `SimpleFunctionType`
     * labeled alternative in `DeduKtParser.functionType`.
     * @param ctx the parse tree
     */
    enterSimpleFunctionType?: (ctx: SimpleFunctionTypeContext) => void;
    /**
     * Exit a parse tree produced by the `SimpleFunctionType`
     * labeled alternative in `DeduKtParser.functionType`.
     * @param ctx the parse tree
     */
    exitSimpleFunctionType?: (ctx: SimpleFunctionTypeContext) => void;
    /**
     * Enter a parse tree produced by the `NonFunctionType`
     * labeled alternative in `DeduKtParser.functionType`.
     * @param ctx the parse tree
     */
    enterNonFunctionType?: (ctx: NonFunctionTypeContext) => void;
    /**
     * Exit a parse tree produced by the `NonFunctionType`
     * labeled alternative in `DeduKtParser.functionType`.
     * @param ctx the parse tree
     */
    exitNonFunctionType?: (ctx: NonFunctionTypeContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.namedParam`.
     * @param ctx the parse tree
     */
    enterNamedParam?: (ctx: NamedParamContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.namedParam`.
     * @param ctx the parse tree
     */
    exitNamedParam?: (ctx: NamedParamContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.relationType`.
     * @param ctx the parse tree
     */
    enterRelationType?: (ctx: RelationTypeContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.relationType`.
     * @param ctx the parse tree
     */
    exitRelationType?: (ctx: RelationTypeContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.relationOp`.
     * @param ctx the parse tree
     */
    enterRelationOp?: (ctx: RelationOpContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.relationOp`.
     * @param ctx the parse tree
     */
    exitRelationOp?: (ctx: RelationOpContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.sumType`.
     * @param ctx the parse tree
     */
    enterSumType?: (ctx: SumTypeContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.sumType`.
     * @param ctx the parse tree
     */
    exitSumType?: (ctx: SumTypeContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.productType`.
     * @param ctx the parse tree
     */
    enterProductType?: (ctx: ProductTypeContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.productType`.
     * @param ctx the parse tree
     */
    exitProductType?: (ctx: ProductTypeContext) => void;
    /**
     * Enter a parse tree produced by the `GroupedType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    enterGroupedType?: (ctx: GroupedTypeContext) => void;
    /**
     * Exit a parse tree produced by the `GroupedType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    exitGroupedType?: (ctx: GroupedTypeContext) => void;
    /**
     * Enter a parse tree produced by the `UnitType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    enterUnitType?: (ctx: UnitTypeContext) => void;
    /**
     * Exit a parse tree produced by the `UnitType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    exitUnitType?: (ctx: UnitTypeContext) => void;
    /**
     * Enter a parse tree produced by the `NamedOrAppliedType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    enterNamedOrAppliedType?: (ctx: NamedOrAppliedTypeContext) => void;
    /**
     * Exit a parse tree produced by the `NamedOrAppliedType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    exitNamedOrAppliedType?: (ctx: NamedOrAppliedTypeContext) => void;
    /**
     * Enter a parse tree produced by the `LiteralTypeIndex`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    enterLiteralTypeIndex?: (ctx: LiteralTypeIndexContext) => void;
    /**
     * Exit a parse tree produced by the `LiteralTypeIndex`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    exitLiteralTypeIndex?: (ctx: LiteralTypeIndexContext) => void;
    /**
     * Enter a parse tree produced by the `StructuralContextType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    enterStructuralContextType?: (ctx: StructuralContextTypeContext) => void;
    /**
     * Exit a parse tree produced by the `StructuralContextType`
     * labeled alternative in `DeduKtParser.typeAtom`.
     * @param ctx the parse tree
     */
    exitStructuralContextType?: (ctx: StructuralContextTypeContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.typeArgs`.
     * @param ctx the parse tree
     */
    enterTypeArgs?: (ctx: TypeArgsContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.typeArgs`.
     * @param ctx the parse tree
     */
    exitTypeArgs?: (ctx: TypeArgsContext) => void;
    /**
     * Enter a parse tree produced by the `VarianceTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    enterVarianceTypeArg?: (ctx: VarianceTypeArgContext) => void;
    /**
     * Exit a parse tree produced by the `VarianceTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    exitVarianceTypeArg?: (ctx: VarianceTypeArgContext) => void;
    /**
     * Enter a parse tree produced by the `QuantifiedTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    enterQuantifiedTypeArg?: (ctx: QuantifiedTypeArgContext) => void;
    /**
     * Exit a parse tree produced by the `QuantifiedTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    exitQuantifiedTypeArg?: (ctx: QuantifiedTypeArgContext) => void;
    /**
     * Enter a parse tree produced by the `DependentArrowTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    enterDependentArrowTypeArg?: (ctx: DependentArrowTypeArgContext) => void;
    /**
     * Exit a parse tree produced by the `DependentArrowTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    exitDependentArrowTypeArg?: (ctx: DependentArrowTypeArgContext) => void;
    /**
     * Enter a parse tree produced by the `ProductTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    enterProductTypeArg?: (ctx: ProductTypeArgContext) => void;
    /**
     * Exit a parse tree produced by the `ProductTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    exitProductTypeArg?: (ctx: ProductTypeArgContext) => void;
    /**
     * Enter a parse tree produced by the `EffectTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    enterEffectTypeArg?: (ctx: EffectTypeArgContext) => void;
    /**
     * Exit a parse tree produced by the `EffectTypeArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    exitEffectTypeArg?: (ctx: EffectTypeArgContext) => void;
    /**
     * Enter a parse tree produced by the `UnresolvedOrArrowArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    enterUnresolvedOrArrowArg?: (ctx: UnresolvedOrArrowArgContext) => void;
    /**
     * Exit a parse tree produced by the `UnresolvedOrArrowArg`
     * labeled alternative in `DeduKtParser.typeArg`.
     * @param ctx the parse tree
     */
    exitUnresolvedOrArrowArg?: (ctx: UnresolvedOrArrowArgContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.typeArgExpr`.
     * @param ctx the parse tree
     */
    enterTypeArgExpr?: (ctx: TypeArgExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.typeArgExpr`.
     * @param ctx the parse tree
     */
    exitTypeArgExpr?: (ctx: TypeArgExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.expr`.
     * @param ctx the parse tree
     */
    enterExpr?: (ctx: ExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.expr`.
     * @param ctx the parse tree
     */
    exitExpr?: (ctx: ExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.inspectionExpr`.
     * @param ctx the parse tree
     */
    enterInspectionExpr?: (ctx: InspectionExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.inspectionExpr`.
     * @param ctx the parse tree
     */
    exitInspectionExpr?: (ctx: InspectionExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.operatorChain`.
     * @param ctx the parse tree
     */
    enterOperatorChain?: (ctx: OperatorChainContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.operatorChain`.
     * @param ctx the parse tree
     */
    exitOperatorChain?: (ctx: OperatorChainContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.chainSegment`.
     * @param ctx the parse tree
     */
    enterChainSegment?: (ctx: ChainSegmentContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.chainSegment`.
     * @param ctx the parse tree
     */
    exitChainSegment?: (ctx: ChainSegmentContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.chainSeparator`.
     * @param ctx the parse tree
     */
    enterChainSeparator?: (ctx: ChainSeparatorContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.chainSeparator`.
     * @param ctx the parse tree
     */
    exitChainSeparator?: (ctx: ChainSeparatorContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.juxtaChain`.
     * @param ctx the parse tree
     */
    enterJuxtaChain?: (ctx: JuxtaChainContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.juxtaChain`.
     * @param ctx the parse tree
     */
    exitJuxtaChain?: (ctx: JuxtaChainContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.operatorToken`.
     * @param ctx the parse tree
     */
    enterOperatorToken?: (ctx: OperatorTokenContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.operatorToken`.
     * @param ctx the parse tree
     */
    exitOperatorToken?: (ctx: OperatorTokenContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.postfixExpr`.
     * @param ctx the parse tree
     */
    enterPostfixExpr?: (ctx: PostfixExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.postfixExpr`.
     * @param ctx the parse tree
     */
    exitPostfixExpr?: (ctx: PostfixExprContext) => void;
    /**
     * Enter a parse tree produced by the `MemberAccessSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    enterMemberAccessSuffix?: (ctx: MemberAccessSuffixContext) => void;
    /**
     * Exit a parse tree produced by the `MemberAccessSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    exitMemberAccessSuffix?: (ctx: MemberAccessSuffixContext) => void;
    /**
     * Enter a parse tree produced by the `TypeArgsSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    enterTypeArgsSuffix?: (ctx: TypeArgsSuffixContext) => void;
    /**
     * Exit a parse tree produced by the `TypeArgsSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    exitTypeArgsSuffix?: (ctx: TypeArgsSuffixContext) => void;
    /**
     * Enter a parse tree produced by the `CallArgsSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    enterCallArgsSuffix?: (ctx: CallArgsSuffixContext) => void;
    /**
     * Exit a parse tree produced by the `CallArgsSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    exitCallArgsSuffix?: (ctx: CallArgsSuffixContext) => void;
    /**
     * Enter a parse tree produced by the `IndexAccessSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    enterIndexAccessSuffix?: (ctx: IndexAccessSuffixContext) => void;
    /**
     * Exit a parse tree produced by the `IndexAccessSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    exitIndexAccessSuffix?: (ctx: IndexAccessSuffixContext) => void;
    /**
     * Enter a parse tree produced by the `ScriptAttachmentSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    enterScriptAttachmentSuffix?: (ctx: ScriptAttachmentSuffixContext) => void;
    /**
     * Exit a parse tree produced by the `ScriptAttachmentSuffix`
     * labeled alternative in `DeduKtParser.postfixSuffix`.
     * @param ctx the parse tree
     */
    exitScriptAttachmentSuffix?: (ctx: ScriptAttachmentSuffixContext) => void;
    /**
     * Enter a parse tree produced by the `SubscriptAttachment`
     * labeled alternative in `DeduKtParser.attachment`.
     * @param ctx the parse tree
     */
    enterSubscriptAttachment?: (ctx: SubscriptAttachmentContext) => void;
    /**
     * Exit a parse tree produced by the `SubscriptAttachment`
     * labeled alternative in `DeduKtParser.attachment`.
     * @param ctx the parse tree
     */
    exitSubscriptAttachment?: (ctx: SubscriptAttachmentContext) => void;
    /**
     * Enter a parse tree produced by the `SuperscriptAttachment`
     * labeled alternative in `DeduKtParser.attachment`.
     * @param ctx the parse tree
     */
    enterSuperscriptAttachment?: (ctx: SuperscriptAttachmentContext) => void;
    /**
     * Exit a parse tree produced by the `SuperscriptAttachment`
     * labeled alternative in `DeduKtParser.attachment`.
     * @param ctx the parse tree
     */
    exitSuperscriptAttachment?: (ctx: SuperscriptAttachmentContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.indexSuffix`.
     * @param ctx the parse tree
     */
    enterIndexSuffix?: (ctx: IndexSuffixContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.indexSuffix`.
     * @param ctx the parse tree
     */
    exitIndexSuffix?: (ctx: IndexSuffixContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.callArgs`.
     * @param ctx the parse tree
     */
    enterCallArgs?: (ctx: CallArgsContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.callArgs`.
     * @param ctx the parse tree
     */
    exitCallArgs?: (ctx: CallArgsContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.argList`.
     * @param ctx the parse tree
     */
    enterArgList?: (ctx: ArgListContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.argList`.
     * @param ctx the parse tree
     */
    exitArgList?: (ctx: ArgListContext) => void;
    /**
     * Enter a parse tree produced by the `NamedArgument`
     * labeled alternative in `DeduKtParser.callArg`.
     * @param ctx the parse tree
     */
    enterNamedArgument?: (ctx: NamedArgumentContext) => void;
    /**
     * Exit a parse tree produced by the `NamedArgument`
     * labeled alternative in `DeduKtParser.callArg`.
     * @param ctx the parse tree
     */
    exitNamedArgument?: (ctx: NamedArgumentContext) => void;
    /**
     * Enter a parse tree produced by the `PositionalArgument`
     * labeled alternative in `DeduKtParser.callArg`.
     * @param ctx the parse tree
     */
    enterPositionalArgument?: (ctx: PositionalArgumentContext) => void;
    /**
     * Exit a parse tree produced by the `PositionalArgument`
     * labeled alternative in `DeduKtParser.callArg`.
     * @param ctx the parse tree
     */
    exitPositionalArgument?: (ctx: PositionalArgumentContext) => void;
    /**
     * Enter a parse tree produced by the `AnonymousFuncPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterAnonymousFuncPrimaryExpr?: (ctx: AnonymousFuncPrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `AnonymousFuncPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitAnonymousFuncPrimaryExpr?: (ctx: AnonymousFuncPrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `QuotePrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterQuotePrimaryExpr?: (ctx: QuotePrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `QuotePrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitQuotePrimaryExpr?: (ctx: QuotePrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `SplicePrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterSplicePrimaryExpr?: (ctx: SplicePrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `SplicePrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitSplicePrimaryExpr?: (ctx: SplicePrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `DoBlockPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterDoBlockPrimaryExpr?: (ctx: DoBlockPrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `DoBlockPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitDoBlockPrimaryExpr?: (ctx: DoBlockPrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `CircumfixPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterCircumfixPrimaryExpr?: (ctx: CircumfixPrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `CircumfixPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitCircumfixPrimaryExpr?: (ctx: CircumfixPrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `LiteralExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterLiteralExpr?: (ctx: LiteralExprContext) => void;
    /**
     * Exit a parse tree produced by the `LiteralExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitLiteralExpr?: (ctx: LiteralExprContext) => void;
    /**
     * Enter a parse tree produced by the `IdentExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterIdentExpr?: (ctx: IdentExprContext) => void;
    /**
     * Exit a parse tree produced by the `IdentExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitIdentExpr?: (ctx: IdentExprContext) => void;
    /**
     * Enter a parse tree produced by the `PipePlaceholderExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterPipePlaceholderExpr?: (ctx: PipePlaceholderExprContext) => void;
    /**
     * Exit a parse tree produced by the `PipePlaceholderExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitPipePlaceholderExpr?: (ctx: PipePlaceholderExprContext) => void;
    /**
     * Enter a parse tree produced by the `MacroSymExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterMacroSymExpr?: (ctx: MacroSymExprContext) => void;
    /**
     * Exit a parse tree produced by the `MacroSymExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitMacroSymExpr?: (ctx: MacroSymExprContext) => void;
    /**
     * Enter a parse tree produced by the `ParenExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterParenExpr?: (ctx: ParenExprContext) => void;
    /**
     * Exit a parse tree produced by the `ParenExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitParenExpr?: (ctx: ParenExprContext) => void;
    /**
     * Enter a parse tree produced by the `BracePrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterBracePrimaryExpr?: (ctx: BracePrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `BracePrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitBracePrimaryExpr?: (ctx: BracePrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `IfPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterIfPrimaryExpr?: (ctx: IfPrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `IfPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitIfPrimaryExpr?: (ctx: IfPrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `WhenPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterWhenPrimaryExpr?: (ctx: WhenPrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `WhenPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitWhenPrimaryExpr?: (ctx: WhenPrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by the `TryPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    enterTryPrimaryExpr?: (ctx: TryPrimaryExprContext) => void;
    /**
     * Exit a parse tree produced by the `TryPrimaryExpr`
     * labeled alternative in `DeduKtParser.primaryExpr`.
     * @param ctx the parse tree
     */
    exitTryPrimaryExpr?: (ctx: TryPrimaryExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.anonymousFuncExpr`.
     * @param ctx the parse tree
     */
    enterAnonymousFuncExpr?: (ctx: AnonymousFuncExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.anonymousFuncExpr`.
     * @param ctx the parse tree
     */
    exitAnonymousFuncExpr?: (ctx: AnonymousFuncExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.quoteExpr`.
     * @param ctx the parse tree
     */
    enterQuoteExpr?: (ctx: QuoteExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.quoteExpr`.
     * @param ctx the parse tree
     */
    exitQuoteExpr?: (ctx: QuoteExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.spliceExpr`.
     * @param ctx the parse tree
     */
    enterSpliceExpr?: (ctx: SpliceExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.spliceExpr`.
     * @param ctx the parse tree
     */
    exitSpliceExpr?: (ctx: SpliceExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.doBlockExpr`.
     * @param ctx the parse tree
     */
    enterDoBlockExpr?: (ctx: DoBlockExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.doBlockExpr`.
     * @param ctx the parse tree
     */
    exitDoBlockExpr?: (ctx: DoBlockExprContext) => void;
    /**
     * Enter a parse tree produced by the `BarCircumfix`
     * labeled alternative in `DeduKtParser.circumfixExpr`.
     * @param ctx the parse tree
     */
    enterBarCircumfix?: (ctx: BarCircumfixContext) => void;
    /**
     * Exit a parse tree produced by the `BarCircumfix`
     * labeled alternative in `DeduKtParser.circumfixExpr`.
     * @param ctx the parse tree
     */
    exitBarCircumfix?: (ctx: BarCircumfixContext) => void;
    /**
     * Enter a parse tree produced by the `NormCircumfix`
     * labeled alternative in `DeduKtParser.circumfixExpr`.
     * @param ctx the parse tree
     */
    enterNormCircumfix?: (ctx: NormCircumfixContext) => void;
    /**
     * Exit a parse tree produced by the `NormCircumfix`
     * labeled alternative in `DeduKtParser.circumfixExpr`.
     * @param ctx the parse tree
     */
    exitNormCircumfix?: (ctx: NormCircumfixContext) => void;
    /**
     * Enter a parse tree produced by the `AngleCircumfix`
     * labeled alternative in `DeduKtParser.circumfixExpr`.
     * @param ctx the parse tree
     */
    enterAngleCircumfix?: (ctx: AngleCircumfixContext) => void;
    /**
     * Exit a parse tree produced by the `AngleCircumfix`
     * labeled alternative in `DeduKtParser.circumfixExpr`.
     * @param ctx the parse tree
     */
    exitAngleCircumfix?: (ctx: AngleCircumfixContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.braceExpr`.
     * @param ctx the parse tree
     */
    enterBraceExpr?: (ctx: BraceExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.braceExpr`.
     * @param ctx the parse tree
     */
    exitBraceExpr?: (ctx: BraceExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.block`.
     * @param ctx the parse tree
     */
    enterBlock?: (ctx: BlockContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.block`.
     * @param ctx the parse tree
     */
    exitBlock?: (ctx: BlockContext) => void;
    /**
     * Enter a parse tree produced by the `EmptyListLiteral`
     * labeled alternative in `DeduKtParser.listLiteral`.
     * @param ctx the parse tree
     */
    enterEmptyListLiteral?: (ctx: EmptyListLiteralContext) => void;
    /**
     * Exit a parse tree produced by the `EmptyListLiteral`
     * labeled alternative in `DeduKtParser.listLiteral`.
     * @param ctx the parse tree
     */
    exitEmptyListLiteral?: (ctx: EmptyListLiteralContext) => void;
    /**
     * Enter a parse tree produced by the `NonEmptyListLiteral`
     * labeled alternative in `DeduKtParser.listLiteral`.
     * @param ctx the parse tree
     */
    enterNonEmptyListLiteral?: (ctx: NonEmptyListLiteralContext) => void;
    /**
     * Exit a parse tree produced by the `NonEmptyListLiteral`
     * labeled alternative in `DeduKtParser.listLiteral`.
     * @param ctx the parse tree
     */
    exitNonEmptyListLiteral?: (ctx: NonEmptyListLiteralContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.ifExpr`.
     * @param ctx the parse tree
     */
    enterIfExpr?: (ctx: IfExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.ifExpr`.
     * @param ctx the parse tree
     */
    exitIfExpr?: (ctx: IfExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.whenExpr`.
     * @param ctx the parse tree
     */
    enterWhenExpr?: (ctx: WhenExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.whenExpr`.
     * @param ctx the parse tree
     */
    exitWhenExpr?: (ctx: WhenExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.whenBranch`.
     * @param ctx the parse tree
     */
    enterWhenBranch?: (ctx: WhenBranchContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.whenBranch`.
     * @param ctx the parse tree
     */
    exitWhenBranch?: (ctx: WhenBranchContext) => void;
    /**
     * Enter a parse tree produced by the `WildcardPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    enterWildcardPattern?: (ctx: WildcardPatternContext) => void;
    /**
     * Exit a parse tree produced by the `WildcardPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    exitWildcardPattern?: (ctx: WildcardPatternContext) => void;
    /**
     * Enter a parse tree produced by the `TypeTestPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    enterTypeTestPattern?: (ctx: TypeTestPatternContext) => void;
    /**
     * Exit a parse tree produced by the `TypeTestPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    exitTypeTestPattern?: (ctx: TypeTestPatternContext) => void;
    /**
     * Enter a parse tree produced by the `RangeTestPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    enterRangeTestPattern?: (ctx: RangeTestPatternContext) => void;
    /**
     * Exit a parse tree produced by the `RangeTestPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    exitRangeTestPattern?: (ctx: RangeTestPatternContext) => void;
    /**
     * Enter a parse tree produced by the `DestructurePattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    enterDestructurePattern?: (ctx: DestructurePatternContext) => void;
    /**
     * Exit a parse tree produced by the `DestructurePattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    exitDestructurePattern?: (ctx: DestructurePatternContext) => void;
    /**
     * Enter a parse tree produced by the `LiteralPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    enterLiteralPattern?: (ctx: LiteralPatternContext) => void;
    /**
     * Exit a parse tree produced by the `LiteralPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    exitLiteralPattern?: (ctx: LiteralPatternContext) => void;
    /**
     * Enter a parse tree produced by the `BinderOrConstPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    enterBinderOrConstPattern?: (ctx: BinderOrConstPatternContext) => void;
    /**
     * Exit a parse tree produced by the `BinderOrConstPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    exitBinderOrConstPattern?: (ctx: BinderOrConstPatternContext) => void;
    /**
     * Enter a parse tree produced by the `ExprPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    enterExprPattern?: (ctx: ExprPatternContext) => void;
    /**
     * Exit a parse tree produced by the `ExprPattern`
     * labeled alternative in `DeduKtParser.pattern`.
     * @param ctx the parse tree
     */
    exitExprPattern?: (ctx: ExprPatternContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.patternList`.
     * @param ctx the parse tree
     */
    enterPatternList?: (ctx: PatternListContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.patternList`.
     * @param ctx the parse tree
     */
    exitPatternList?: (ctx: PatternListContext) => void;
    /**
     * Enter a parse tree produced by the `WhileLoop`
     * labeled alternative in `DeduKtParser.loopStatement`.
     * @param ctx the parse tree
     */
    enterWhileLoop?: (ctx: WhileLoopContext) => void;
    /**
     * Exit a parse tree produced by the `WhileLoop`
     * labeled alternative in `DeduKtParser.loopStatement`.
     * @param ctx the parse tree
     */
    exitWhileLoop?: (ctx: WhileLoopContext) => void;
    /**
     * Enter a parse tree produced by the `ForLoop`
     * labeled alternative in `DeduKtParser.loopStatement`.
     * @param ctx the parse tree
     */
    enterForLoop?: (ctx: ForLoopContext) => void;
    /**
     * Exit a parse tree produced by the `ForLoop`
     * labeled alternative in `DeduKtParser.loopStatement`.
     * @param ctx the parse tree
     */
    exitForLoop?: (ctx: ForLoopContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.tryExpr`.
     * @param ctx the parse tree
     */
    enterTryExpr?: (ctx: TryExprContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.tryExpr`.
     * @param ctx the parse tree
     */
    exitTryExpr?: (ctx: TryExprContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.catchClause`.
     * @param ctx the parse tree
     */
    enterCatchClause?: (ctx: CatchClauseContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.catchClause`.
     * @param ctx the parse tree
     */
    exitCatchClause?: (ctx: CatchClauseContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.finallyClause`.
     * @param ctx the parse tree
     */
    enterFinallyClause?: (ctx: FinallyClauseContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.finallyClause`.
     * @param ctx the parse tree
     */
    exitFinallyClause?: (ctx: FinallyClauseContext) => void;
    /**
     * Enter a parse tree produced by `DeduKtParser.literal`.
     * @param ctx the parse tree
     */
    enterLiteral?: (ctx: LiteralContext) => void;
    /**
     * Exit a parse tree produced by `DeduKtParser.literal`.
     * @param ctx the parse tree
     */
    exitLiteral?: (ctx: LiteralContext) => void;

    visitTerminal(node: TerminalNode): void {}
    visitErrorNode(node: ErrorNode): void {}
    enterEveryRule(node: ParserRuleContext): void {}
    exitEveryRule(node: ParserRuleContext): void {}
}

