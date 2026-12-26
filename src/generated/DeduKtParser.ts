// Generated from spec/DeduKtParser.g4 by ANTLR 4.13.1

import * as antlr from "antlr4ng";
import { Token } from "antlr4ng";

import { DeduKtParserListener } from "./DeduKtParserListener.js";
// for running tests with parameters, TODO: discuss strategy for typed parameters in CI
// eslint-disable-next-line no-unused-vars
type int = number;


export class DeduKtParser extends antlr.Parser {
    public static readonly DOC_COMMENT = 1;
    public static readonly BLOCK_COMMENT = 2;
    public static readonly LINE_COMMENT = 3;
    public static readonly WS = 4;
    public static readonly PACKAGE = 5;
    public static readonly USING = 6;
    public static readonly LOCAL = 7;
    public static readonly LAZY = 8;
    public static readonly MUT = 9;
    public static readonly RETURN = 10;
    public static readonly IF = 11;
    public static readonly ELSE = 12;
    public static readonly WHEN = 13;
    public static readonly WHILE = 14;
    public static readonly FOR = 15;
    public static readonly IN = 16;
    public static readonly IS = 17;
    public static readonly BREAK = 18;
    public static readonly CONTINUE = 19;
    public static readonly TRY = 20;
    public static readonly CATCH = 21;
    public static readonly FINALLY = 22;
    public static readonly THROW = 23;
    public static readonly SEALED = 24;
    public static readonly ENUM = 25;
    public static readonly OUT = 26;
    public static readonly FORALL = 27;
    public static readonly EXISTS = 28;
    public static readonly AXIOM = 29;
    public static readonly QUOTE = 30;
    public static readonly SPLICE = 31;
    public static readonly DO = 32;
    public static readonly NOTATION = 33;
    public static readonly TRUE = 34;
    public static readonly FALSE = 35;
    public static readonly WALRUS = 36;
    public static readonly MUT_ASSIGN = 37;
    public static readonly ARROW = 38;
    public static readonly DOUBLE_COLON = 39;
    public static readonly SUBTYPE = 40;
    public static readonly SUPERTYPE = 41;
    public static readonly DOUBLE_QUESTION = 42;
    public static readonly SUBSCRIPT_OPEN = 43;
    public static readonly SUPERSCRIPT_OPEN = 44;
    public static readonly LE = 45;
    public static readonly GE = 46;
    public static readonly NEQ = 47;
    public static readonly EQEQ = 48;
    public static readonly AND_AND = 49;
    public static readonly OR_OR = 50;
    public static readonly SEMI = 51;
    public static readonly COMMA = 52;
    public static readonly COLON = 53;
    public static readonly EQ = 54;
    public static readonly AMP = 55;
    public static readonly AT = 56;
    public static readonly QUESTION = 57;
    public static readonly BACKTICK = 58;
    public static readonly CARET = 59;
    public static readonly PIPE = 60;
    public static readonly LBRACE = 61;
    public static readonly RBRACE = 62;
    public static readonly LPAREN = 63;
    public static readonly RPAREN = 64;
    public static readonly LBRACK = 65;
    public static readonly RBRACK = 66;
    public static readonly LANGLE = 67;
    public static readonly RANGLE = 68;
    public static readonly LANGLE_BRACK = 69;
    public static readonly RANGLE_BRACK = 70;
    public static readonly NORM_DELIM = 71;
    public static readonly DOT_NAME = 72;
    public static readonly DOT = 73;
    public static readonly FLOAT_LITERAL = 74;
    public static readonly HEX_LITERAL = 75;
    public static readonly OCT_LITERAL = 76;
    public static readonly BIN_LITERAL = 77;
    public static readonly INT_LITERAL = 78;
    public static readonly MALFORMED_NUMBER = 79;
    public static readonly CHAR_LITERAL = 80;
    public static readonly MULTILINE_STRING = 81;
    public static readonly STRING_LITERAL = 82;
    public static readonly BAD_STRING = 83;
    public static readonly UNTERMINATED_STRING = 84;
    public static readonly BAD_CHAR = 85;
    public static readonly UNTERMINATED_CHAR = 86;
    public static readonly MACRO_SYM = 87;
    public static readonly UNDERSCORE = 88;
    public static readonly IDENT = 89;
    public static readonly SYMBOL = 90;
    public static readonly RULE_deduktFile = 0;
    public static readonly RULE_topItem = 1;
    public static readonly RULE_packageStatement = 2;
    public static readonly RULE_qualifiedName = 3;
    public static readonly RULE_statement = 4;
    public static readonly RULE_localBlock = 5;
    public static readonly RULE_localBlockItem = 6;
    public static readonly RULE_usingStatement = 7;
    public static readonly RULE_notationDeclaration = 8;
    public static readonly RULE_axiomDeclaration = 9;
    public static readonly RULE_definitionStatement = 10;
    public static readonly RULE_abstractDeclaration = 11;
    public static readonly RULE_mutationStatement = 12;
    public static readonly RULE_assignableTarget = 13;
    public static readonly RULE_returnStatement = 14;
    public static readonly RULE_jumpStatement = 15;
    public static readonly RULE_expressionStatement = 16;
    public static readonly RULE_annotation = 17;
    public static readonly RULE_header = 18;
    public static readonly RULE_headerWithConstraint = 19;
    public static readonly RULE_nameList = 20;
    public static readonly RULE_binderName = 21;
    public static readonly RULE_genericParams = 22;
    public static readonly RULE_genericParam = 23;
    public static readonly RULE_varianceModifier = 24;
    public static readonly RULE_constraint = 25;
    public static readonly RULE_constraintOp = 26;
    public static readonly RULE_constraintList = 27;
    public static readonly RULE_typeExpr = 28;
    public static readonly RULE_quantifiedProp = 29;
    public static readonly RULE_functionType = 30;
    public static readonly RULE_namedParam = 31;
    public static readonly RULE_relationType = 32;
    public static readonly RULE_relationOp = 33;
    public static readonly RULE_sumType = 34;
    public static readonly RULE_productType = 35;
    public static readonly RULE_typeAtom = 36;
    public static readonly RULE_typeArgs = 37;
    public static readonly RULE_typeArg = 38;
    public static readonly RULE_typeArgExpr = 39;
    public static readonly RULE_expr = 40;
    public static readonly RULE_inspectionExpr = 41;
    public static readonly RULE_operatorChain = 42;
    public static readonly RULE_chainSegment = 43;
    public static readonly RULE_chainSeparator = 44;
    public static readonly RULE_juxtaChain = 45;
    public static readonly RULE_operatorToken = 46;
    public static readonly RULE_postfixExpr = 47;
    public static readonly RULE_postfixSuffix = 48;
    public static readonly RULE_attachment = 49;
    public static readonly RULE_indexSuffix = 50;
    public static readonly RULE_callArgs = 51;
    public static readonly RULE_argList = 52;
    public static readonly RULE_callArg = 53;
    public static readonly RULE_primaryExpr = 54;
    public static readonly RULE_anonymousFuncExpr = 55;
    public static readonly RULE_quoteExpr = 56;
    public static readonly RULE_spliceExpr = 57;
    public static readonly RULE_doBlockExpr = 58;
    public static readonly RULE_circumfixExpr = 59;
    public static readonly RULE_braceExpr = 60;
    public static readonly RULE_block = 61;
    public static readonly RULE_listLiteral = 62;
    public static readonly RULE_ifExpr = 63;
    public static readonly RULE_whenExpr = 64;
    public static readonly RULE_whenBranch = 65;
    public static readonly RULE_pattern = 66;
    public static readonly RULE_patternList = 67;
    public static readonly RULE_loopStatement = 68;
    public static readonly RULE_tryExpr = 69;
    public static readonly RULE_catchClause = 70;
    public static readonly RULE_finallyClause = 71;
    public static readonly RULE_literal = 72;

    public static readonly literalNames = [
        null, null, null, null, null, "'package'", "'using'", "'local'", 
        "'lazy'", "'mut'", "'return'", "'if'", "'else'", "'when'", "'while'", 
        "'for'", "'in'", "'is'", "'break'", "'continue'", "'try'", "'catch'", 
        "'finally'", "'throw'", "'sealed'", "'enum'", "'out'", "'forall'", 
        "'exists'", "'axiom'", "'quote'", "'splice'", "'do'", "'notation'", 
        "'true'", "'false'", "':='", "'<-'", "'->'", "'::'", "'<:'", "':>'", 
        "'??'", "'_{'", "'^{'", "'<='", "'>='", "'!='", "'=='", "'&&'", 
        "'||'", "';'", "','", "':'", "'='", "'&'", "'@'", "'?'", "'`'", 
        "'^'", "'|'", "'{'", "'}'", "'('", "')'", "'['", "']'", "'<'", "'>'", 
        "'\\u27E8'", "'\\u27E9'", "'\\u2016'", null, "'.'", null, null, 
        null, null, null, null, null, null, null, null, null, null, null, 
        null, "'_'"
    ];

    public static readonly symbolicNames = [
        null, "DOC_COMMENT", "BLOCK_COMMENT", "LINE_COMMENT", "WS", "PACKAGE", 
        "USING", "LOCAL", "LAZY", "MUT", "RETURN", "IF", "ELSE", "WHEN", 
        "WHILE", "FOR", "IN", "IS", "BREAK", "CONTINUE", "TRY", "CATCH", 
        "FINALLY", "THROW", "SEALED", "ENUM", "OUT", "FORALL", "EXISTS", 
        "AXIOM", "QUOTE", "SPLICE", "DO", "NOTATION", "TRUE", "FALSE", "WALRUS", 
        "MUT_ASSIGN", "ARROW", "DOUBLE_COLON", "SUBTYPE", "SUPERTYPE", "DOUBLE_QUESTION", 
        "SUBSCRIPT_OPEN", "SUPERSCRIPT_OPEN", "LE", "GE", "NEQ", "EQEQ", 
        "AND_AND", "OR_OR", "SEMI", "COMMA", "COLON", "EQ", "AMP", "AT", 
        "QUESTION", "BACKTICK", "CARET", "PIPE", "LBRACE", "RBRACE", "LPAREN", 
        "RPAREN", "LBRACK", "RBRACK", "LANGLE", "RANGLE", "LANGLE_BRACK", 
        "RANGLE_BRACK", "NORM_DELIM", "DOT_NAME", "DOT", "FLOAT_LITERAL", 
        "HEX_LITERAL", "OCT_LITERAL", "BIN_LITERAL", "INT_LITERAL", "MALFORMED_NUMBER", 
        "CHAR_LITERAL", "MULTILINE_STRING", "STRING_LITERAL", "BAD_STRING", 
        "UNTERMINATED_STRING", "BAD_CHAR", "UNTERMINATED_CHAR", "MACRO_SYM", 
        "UNDERSCORE", "IDENT", "SYMBOL"
    ];
    public static readonly ruleNames = [
        "deduktFile", "topItem", "packageStatement", "qualifiedName", "statement", 
        "localBlock", "localBlockItem", "usingStatement", "notationDeclaration", 
        "axiomDeclaration", "definitionStatement", "abstractDeclaration", 
        "mutationStatement", "assignableTarget", "returnStatement", "jumpStatement", 
        "expressionStatement", "annotation", "header", "headerWithConstraint", 
        "nameList", "binderName", "genericParams", "genericParam", "varianceModifier", 
        "constraint", "constraintOp", "constraintList", "typeExpr", "quantifiedProp", 
        "functionType", "namedParam", "relationType", "relationOp", "sumType", 
        "productType", "typeAtom", "typeArgs", "typeArg", "typeArgExpr", 
        "expr", "inspectionExpr", "operatorChain", "chainSegment", "chainSeparator", 
        "juxtaChain", "operatorToken", "postfixExpr", "postfixSuffix", "attachment", 
        "indexSuffix", "callArgs", "argList", "callArg", "primaryExpr", 
        "anonymousFuncExpr", "quoteExpr", "spliceExpr", "doBlockExpr", "circumfixExpr", 
        "braceExpr", "block", "listLiteral", "ifExpr", "whenExpr", "whenBranch", 
        "pattern", "patternList", "loopStatement", "tryExpr", "catchClause", 
        "finallyClause", "literal",
    ];

    public get grammarFileName(): string { return "DeduKtParser.g4"; }
    public get literalNames(): (string | null)[] { return DeduKtParser.literalNames; }
    public get symbolicNames(): (string | null)[] { return DeduKtParser.symbolicNames; }
    public get ruleNames(): string[] { return DeduKtParser.ruleNames; }
    public get serializedATN(): number[] { return DeduKtParser._serializedATN; }

    protected createFailedPredicateException(predicate?: string, message?: string): antlr.FailedPredicateException {
        return new antlr.FailedPredicateException(this, predicate, message);
    }

    public constructor(input: antlr.TokenStream) {
        super(input);
        this.interpreter = new antlr.ParserATNSimulator(this, DeduKtParser._ATN, DeduKtParser.decisionsToDFA, new antlr.PredictionContextCache());
    }
    public deduktFile(): DeduktFileContext {
        let localContext = new DeduktFileContext(this.context, this.state);
        this.enterRule(localContext, 0, DeduKtParser.RULE_deduktFile);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 149;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3818713056) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2974277647) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                {
                {
                this.state = 146;
                this.topItem();
                }
                }
                this.state = 151;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            this.state = 152;
            this.match(DeduKtParser.EOF);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public topItem(): TopItemContext {
        let localContext = new TopItemContext(this.context, this.state);
        this.enterRule(localContext, 2, DeduKtParser.RULE_topItem);
        let _la: number;
        try {
            this.state = 159;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 2, this.context) ) {
            case 1:
                localContext = new UnnamedContextContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 154;
                this.block();
                this.state = 156;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 51) {
                    {
                    this.state = 155;
                    this.match(DeduKtParser.SEMI);
                    }
                }

                }
                break;
            case 2:
                localContext = new HeadedItemContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 158;
                this.statement();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public packageStatement(): PackageStatementContext {
        let localContext = new PackageStatementContext(this.context, this.state);
        this.enterRule(localContext, 4, DeduKtParser.RULE_packageStatement);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 161;
            this.match(DeduKtParser.PACKAGE);
            this.state = 162;
            this.qualifiedName();
            this.state = 163;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public qualifiedName(): QualifiedNameContext {
        let localContext = new QualifiedNameContext(this.context, this.state);
        this.enterRule(localContext, 6, DeduKtParser.RULE_qualifiedName);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 165;
            this.match(DeduKtParser.IDENT);
            this.state = 169;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 72) {
                {
                {
                this.state = 166;
                this.match(DeduKtParser.DOT_NAME);
                }
                }
                this.state = 171;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public statement(): StatementContext {
        let localContext = new StatementContext(this.context, this.state);
        this.enterRule(localContext, 8, DeduKtParser.RULE_statement);
        let _la: number;
        try {
            this.state = 250;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 15, this.context) ) {
            case 1:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 172;
                this.packageStatement();
                }
                break;
            case 2:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 176;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 173;
                    this.annotation();
                    }
                    }
                    this.state = 178;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 179;
                this.localBlock();
                }
                break;
            case 3:
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 183;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 180;
                    this.annotation();
                    }
                    }
                    this.state = 185;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 186;
                this.usingStatement();
                }
                break;
            case 4:
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 190;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 187;
                    this.annotation();
                    }
                    }
                    this.state = 192;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 193;
                this.axiomDeclaration();
                }
                break;
            case 5:
                this.enterOuterAlt(localContext, 5);
                {
                this.state = 197;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 194;
                    this.annotation();
                    }
                    }
                    this.state = 199;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 200;
                this.definitionStatement();
                }
                break;
            case 6:
                this.enterOuterAlt(localContext, 6);
                {
                this.state = 204;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 201;
                    this.annotation();
                    }
                    }
                    this.state = 206;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 207;
                this.abstractDeclaration();
                }
                break;
            case 7:
                this.enterOuterAlt(localContext, 7);
                {
                this.state = 211;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 208;
                    this.annotation();
                    }
                    }
                    this.state = 213;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 214;
                this.mutationStatement();
                }
                break;
            case 8:
                this.enterOuterAlt(localContext, 8);
                {
                this.state = 218;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 215;
                    this.annotation();
                    }
                    }
                    this.state = 220;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 221;
                this.returnStatement();
                }
                break;
            case 9:
                this.enterOuterAlt(localContext, 9);
                {
                this.state = 225;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 222;
                    this.annotation();
                    }
                    }
                    this.state = 227;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 228;
                this.loopStatement();
                }
                break;
            case 10:
                this.enterOuterAlt(localContext, 10);
                {
                this.state = 232;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 229;
                    this.annotation();
                    }
                    }
                    this.state = 234;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 235;
                this.jumpStatement();
                }
                break;
            case 11:
                this.enterOuterAlt(localContext, 11);
                {
                this.state = 239;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 236;
                    this.annotation();
                    }
                    }
                    this.state = 241;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 242;
                this.expressionStatement();
                }
                break;
            case 12:
                this.enterOuterAlt(localContext, 12);
                {
                this.state = 246;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 243;
                    this.annotation();
                    }
                    }
                    this.state = 248;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 249;
                this.notationDeclaration();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public localBlock(): LocalBlockContext {
        let localContext = new LocalBlockContext(this.context, this.state);
        this.enterRule(localContext, 10, DeduKtParser.RULE_localBlock);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 252;
            this.match(DeduKtParser.LOCAL);
            this.state = 253;
            this.match(DeduKtParser.LBRACE);
            this.state = 257;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while ((((_la) & ~0x1F) === 0 && ((1 << _la) & 50332608) !== 0) || _la === 33 || _la === 56 || _la === 88 || _la === 89) {
                {
                {
                this.state = 254;
                this.localBlockItem();
                }
                }
                this.state = 259;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            this.state = 260;
            this.match(DeduKtParser.RBRACE);
            this.state = 261;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public localBlockItem(): LocalBlockItemContext {
        let localContext = new LocalBlockItemContext(this.context, this.state);
        this.enterRule(localContext, 12, DeduKtParser.RULE_localBlockItem);
        let _la: number;
        try {
            this.state = 291;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 21, this.context) ) {
            case 1:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 266;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 263;
                    this.annotation();
                    }
                    }
                    this.state = 268;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 269;
                this.usingStatement();
                }
                break;
            case 2:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 273;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 270;
                    this.annotation();
                    }
                    }
                    this.state = 275;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 276;
                this.definitionStatement();
                }
                break;
            case 3:
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 280;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 277;
                    this.annotation();
                    }
                    }
                    this.state = 282;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 283;
                this.abstractDeclaration();
                }
                break;
            case 4:
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 287;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 284;
                    this.annotation();
                    }
                    }
                    this.state = 289;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 290;
                this.notationDeclaration();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public usingStatement(): UsingStatementContext {
        let localContext = new UsingStatementContext(this.context, this.state);
        this.enterRule(localContext, 14, DeduKtParser.RULE_usingStatement);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 294;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 7) {
                {
                this.state = 293;
                this.match(DeduKtParser.LOCAL);
                }
            }

            this.state = 296;
            this.match(DeduKtParser.USING);
            this.state = 297;
            this.expr();
            this.state = 298;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public notationDeclaration(): NotationDeclarationContext {
        let localContext = new NotationDeclarationContext(this.context, this.state);
        this.enterRule(localContext, 16, DeduKtParser.RULE_notationDeclaration);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 301;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 7) {
                {
                this.state = 300;
                this.match(DeduKtParser.LOCAL);
                }
            }

            this.state = 303;
            this.match(DeduKtParser.NOTATION);
            this.state = 305;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 67) {
                {
                this.state = 304;
                this.genericParams();
                }
            }

            this.state = 307;
            this.postfixExpr();
            this.state = 308;
            this.match(DeduKtParser.EQ);
            this.state = 309;
            this.operatorChain();
            this.state = 315;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 11) {
                {
                this.state = 310;
                this.match(DeduKtParser.IF);
                this.state = 311;
                this.match(DeduKtParser.LPAREN);
                this.state = 312;
                this.expr();
                this.state = 313;
                this.match(DeduKtParser.RPAREN);
                }
            }

            this.state = 317;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public axiomDeclaration(): AxiomDeclarationContext {
        let localContext = new AxiomDeclarationContext(this.context, this.state);
        this.enterRule(localContext, 18, DeduKtParser.RULE_axiomDeclaration);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 320;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 7) {
                {
                this.state = 319;
                this.match(DeduKtParser.LOCAL);
                }
            }

            this.state = 322;
            this.match(DeduKtParser.AXIOM);
            this.state = 323;
            this.headerWithConstraint();
            this.state = 324;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public definitionStatement(): DefinitionStatementContext {
        let localContext = new DefinitionStatementContext(this.context, this.state);
        this.enterRule(localContext, 20, DeduKtParser.RULE_definitionStatement);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 327;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 7) {
                {
                this.state = 326;
                this.match(DeduKtParser.LOCAL);
                }
            }

            this.state = 330;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 8 || _la === 9) {
                {
                this.state = 329;
                _la = this.tokenStream.LA(1);
                if(!(_la === 8 || _la === 9)) {
                this.errorHandler.recoverInline(this);
                }
                else {
                    this.errorHandler.reportMatch(this);
                    this.consume();
                }
                }
            }

            this.state = 333;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 24 || _la === 25) {
                {
                this.state = 332;
                _la = this.tokenStream.LA(1);
                if(!(_la === 24 || _la === 25)) {
                this.errorHandler.recoverInline(this);
                }
                else {
                    this.errorHandler.reportMatch(this);
                    this.consume();
                }
                }
            }

            this.state = 335;
            this.header();
            this.state = 336;
            this.match(DeduKtParser.WALRUS);
            this.state = 337;
            this.expr();
            this.state = 338;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public abstractDeclaration(): AbstractDeclarationContext {
        let localContext = new AbstractDeclarationContext(this.context, this.state);
        this.enterRule(localContext, 22, DeduKtParser.RULE_abstractDeclaration);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 341;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 7) {
                {
                this.state = 340;
                this.match(DeduKtParser.LOCAL);
                }
            }

            this.state = 344;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 9) {
                {
                this.state = 343;
                this.match(DeduKtParser.MUT);
                }
            }

            this.state = 347;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 24 || _la === 25) {
                {
                this.state = 346;
                _la = this.tokenStream.LA(1);
                if(!(_la === 24 || _la === 25)) {
                this.errorHandler.recoverInline(this);
                }
                else {
                    this.errorHandler.reportMatch(this);
                    this.consume();
                }
                }
            }

            this.state = 349;
            this.headerWithConstraint();
            this.state = 350;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public mutationStatement(): MutationStatementContext {
        let localContext = new MutationStatementContext(this.context, this.state);
        this.enterRule(localContext, 24, DeduKtParser.RULE_mutationStatement);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 352;
            this.assignableTarget();
            this.state = 353;
            this.match(DeduKtParser.MUT_ASSIGN);
            this.state = 354;
            this.expr();
            this.state = 355;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public assignableTarget(): AssignableTargetContext {
        let localContext = new AssignableTargetContext(this.context, this.state);
        this.enterRule(localContext, 26, DeduKtParser.RULE_assignableTarget);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 357;
            this.match(DeduKtParser.IDENT);
            this.state = 362;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 65 || _la === 72) {
                {
                this.state = 360;
                this.errorHandler.sync(this);
                switch (this.tokenStream.LA(1)) {
                case DeduKtParser.DOT_NAME:
                    {
                    this.state = 358;
                    this.match(DeduKtParser.DOT_NAME);
                    }
                    break;
                case DeduKtParser.LBRACK:
                    {
                    this.state = 359;
                    this.indexSuffix();
                    }
                    break;
                default:
                    throw new antlr.NoViableAltException(this);
                }
                }
                this.state = 364;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public returnStatement(): ReturnStatementContext {
        let localContext = new ReturnStatementContext(this.context, this.state);
        this.enterRule(localContext, 28, DeduKtParser.RULE_returnStatement);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 365;
            this.match(DeduKtParser.RETURN);
            this.state = 367;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3222284288) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2957500429) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                {
                this.state = 366;
                this.expr();
                }
            }

            this.state = 369;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public jumpStatement(): JumpStatementContext {
        let localContext = new JumpStatementContext(this.context, this.state);
        this.enterRule(localContext, 30, DeduKtParser.RULE_jumpStatement);
        let _la: number;
        try {
            this.state = 389;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.BREAK:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 371;
                this.match(DeduKtParser.BREAK);
                this.state = 375;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 61) {
                    {
                    this.state = 372;
                    this.match(DeduKtParser.LBRACE);
                    this.state = 373;
                    this.match(DeduKtParser.IDENT);
                    this.state = 374;
                    this.match(DeduKtParser.RBRACE);
                    }
                }

                this.state = 377;
                this.match(DeduKtParser.SEMI);
                }
                break;
            case DeduKtParser.CONTINUE:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 378;
                this.match(DeduKtParser.CONTINUE);
                this.state = 382;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 61) {
                    {
                    this.state = 379;
                    this.match(DeduKtParser.LBRACE);
                    this.state = 380;
                    this.match(DeduKtParser.IDENT);
                    this.state = 381;
                    this.match(DeduKtParser.RBRACE);
                    }
                }

                this.state = 384;
                this.match(DeduKtParser.SEMI);
                }
                break;
            case DeduKtParser.THROW:
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 385;
                this.match(DeduKtParser.THROW);
                this.state = 386;
                this.expr();
                this.state = 387;
                this.match(DeduKtParser.SEMI);
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public expressionStatement(): ExpressionStatementContext {
        let localContext = new ExpressionStatementContext(this.context, this.state);
        this.enterRule(localContext, 32, DeduKtParser.RULE_expressionStatement);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 391;
            this.expr();
            this.state = 392;
            this.match(DeduKtParser.SEMI);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public annotation(): AnnotationContext {
        let localContext = new AnnotationContext(this.context, this.state);
        this.enterRule(localContext, 34, DeduKtParser.RULE_annotation);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 394;
            this.match(DeduKtParser.AT);
            this.state = 395;
            this.match(DeduKtParser.IDENT);
            this.state = 397;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 39, this.context) ) {
            case 1:
                {
                this.state = 396;
                this.callArgs();
                }
                break;
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public header(): HeaderContext {
        let localContext = new HeaderContext(this.context, this.state);
        this.enterRule(localContext, 36, DeduKtParser.RULE_header);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 399;
            this.nameList();
            this.state = 401;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 67) {
                {
                this.state = 400;
                this.genericParams();
                }
            }

            this.state = 406;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (((((_la - 39)) & ~0x1F) === 0 && ((1 << (_la - 39)) & 16391) !== 0)) {
                {
                {
                this.state = 403;
                this.constraint();
                }
                }
                this.state = 408;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public headerWithConstraint(): HeaderWithConstraintContext {
        let localContext = new HeaderWithConstraintContext(this.context, this.state);
        this.enterRule(localContext, 38, DeduKtParser.RULE_headerWithConstraint);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 409;
            this.nameList();
            this.state = 411;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 67) {
                {
                this.state = 410;
                this.genericParams();
                }
            }

            this.state = 414;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            do {
                {
                {
                this.state = 413;
                this.constraint();
                }
                }
                this.state = 416;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            } while (((((_la - 39)) & ~0x1F) === 0 && ((1 << (_la - 39)) & 16391) !== 0));
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public nameList(): NameListContext {
        let localContext = new NameListContext(this.context, this.state);
        this.enterRule(localContext, 40, DeduKtParser.RULE_nameList);
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 418;
            this.binderName();
            this.state = 423;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 44, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 419;
                    this.match(DeduKtParser.COMMA);
                    this.state = 420;
                    this.binderName();
                    }
                    }
                }
                this.state = 425;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 44, this.context);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public binderName(): BinderNameContext {
        let localContext = new BinderNameContext(this.context, this.state);
        this.enterRule(localContext, 42, DeduKtParser.RULE_binderName);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 426;
            _la = this.tokenStream.LA(1);
            if(!(_la === 88 || _la === 89)) {
            this.errorHandler.recoverInline(this);
            }
            else {
                this.errorHandler.reportMatch(this);
                this.consume();
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public genericParams(): GenericParamsContext {
        let localContext = new GenericParamsContext(this.context, this.state);
        this.enterRule(localContext, 44, DeduKtParser.RULE_genericParams);
        let _la: number;
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 428;
            this.match(DeduKtParser.LANGLE);
            this.state = 429;
            this.genericParam();
            this.state = 434;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 45, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 430;
                    this.match(DeduKtParser.COMMA);
                    this.state = 431;
                    this.genericParam();
                    }
                    }
                }
                this.state = 436;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 45, this.context);
            }
            this.state = 438;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 52) {
                {
                this.state = 437;
                this.match(DeduKtParser.COMMA);
                }
            }

            this.state = 440;
            this.match(DeduKtParser.RANGLE);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public genericParam(): GenericParamContext {
        let localContext = new GenericParamContext(this.context, this.state);
        this.enterRule(localContext, 46, DeduKtParser.RULE_genericParam);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 443;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 16 || _la === 26) {
                {
                this.state = 442;
                this.varianceModifier();
                }
            }

            this.state = 445;
            this.nameList();
            this.state = 449;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (((((_la - 39)) & ~0x1F) === 0 && ((1 << (_la - 39)) & 16391) !== 0)) {
                {
                {
                this.state = 446;
                this.constraint();
                }
                }
                this.state = 451;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public varianceModifier(): VarianceModifierContext {
        let localContext = new VarianceModifierContext(this.context, this.state);
        this.enterRule(localContext, 48, DeduKtParser.RULE_varianceModifier);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 452;
            _la = this.tokenStream.LA(1);
            if(!(_la === 16 || _la === 26)) {
            this.errorHandler.recoverInline(this);
            }
            else {
                this.errorHandler.reportMatch(this);
                this.consume();
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public constraint(): ConstraintContext {
        let localContext = new ConstraintContext(this.context, this.state);
        this.enterRule(localContext, 50, DeduKtParser.RULE_constraint);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 454;
            this.constraintOp();
            this.state = 455;
            this.constraintList();
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public constraintOp(): ConstraintOpContext {
        let localContext = new ConstraintOpContext(this.context, this.state);
        this.enterRule(localContext, 52, DeduKtParser.RULE_constraintOp);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 457;
            _la = this.tokenStream.LA(1);
            if(!(((((_la - 39)) & ~0x1F) === 0 && ((1 << (_la - 39)) & 16391) !== 0))) {
            this.errorHandler.recoverInline(this);
            }
            else {
                this.errorHandler.reportMatch(this);
                this.consume();
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public constraintList(): ConstraintListContext {
        let localContext = new ConstraintListContext(this.context, this.state);
        this.enterRule(localContext, 54, DeduKtParser.RULE_constraintList);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 459;
            this.typeExpr();
            this.state = 464;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 55) {
                {
                {
                this.state = 460;
                this.match(DeduKtParser.AMP);
                this.state = 461;
                this.typeExpr();
                }
                }
                this.state = 466;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public typeExpr(): TypeExprContext {
        let localContext = new TypeExprContext(this.context, this.state);
        this.enterRule(localContext, 56, DeduKtParser.RULE_typeExpr);
        let _la: number;
        try {
            this.state = 475;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.FORALL:
            case DeduKtParser.EXISTS:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 467;
                this.quantifiedProp();
                }
                break;
            case DeduKtParser.TRUE:
            case DeduKtParser.FALSE:
            case DeduKtParser.AT:
            case DeduKtParser.LBRACE:
            case DeduKtParser.LPAREN:
            case DeduKtParser.FLOAT_LITERAL:
            case DeduKtParser.HEX_LITERAL:
            case DeduKtParser.OCT_LITERAL:
            case DeduKtParser.BIN_LITERAL:
            case DeduKtParser.INT_LITERAL:
            case DeduKtParser.CHAR_LITERAL:
            case DeduKtParser.MULTILINE_STRING:
            case DeduKtParser.STRING_LITERAL:
            case DeduKtParser.IDENT:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 471;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 56) {
                    {
                    {
                    this.state = 468;
                    this.annotation();
                    }
                    }
                    this.state = 473;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 474;
                this.functionType();
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public quantifiedProp(): QuantifiedPropContext {
        let localContext = new QuantifiedPropContext(this.context, this.state);
        this.enterRule(localContext, 58, DeduKtParser.RULE_quantifiedProp);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 477;
            _la = this.tokenStream.LA(1);
            if(!(_la === 27 || _la === 28)) {
            this.errorHandler.recoverInline(this);
            }
            else {
                this.errorHandler.reportMatch(this);
                this.consume();
            }
            this.state = 478;
            this.match(DeduKtParser.LPAREN);
            this.state = 479;
            this.namedParam();
            this.state = 484;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 52) {
                {
                {
                this.state = 480;
                this.match(DeduKtParser.COMMA);
                this.state = 481;
                this.namedParam();
                }
                }
                this.state = 486;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            this.state = 487;
            this.match(DeduKtParser.RPAREN);
            this.state = 488;
            this.match(DeduKtParser.COMMA);
            this.state = 489;
            this.typeExpr();
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public functionType(): FunctionTypeContext {
        let localContext = new FunctionTypeContext(this.context, this.state);
        this.enterRule(localContext, 60, DeduKtParser.RULE_functionType);
        let _la: number;
        try {
            this.state = 509;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 54, this.context) ) {
            case 1:
                localContext = new DependentFunctionTypeContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 491;
                this.match(DeduKtParser.LPAREN);
                this.state = 492;
                this.namedParam();
                this.state = 497;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 52) {
                    {
                    {
                    this.state = 493;
                    this.match(DeduKtParser.COMMA);
                    this.state = 494;
                    this.namedParam();
                    }
                    }
                    this.state = 499;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 500;
                this.match(DeduKtParser.RPAREN);
                this.state = 501;
                this.match(DeduKtParser.ARROW);
                this.state = 502;
                this.typeExpr();
                }
                break;
            case 2:
                localContext = new SimpleFunctionTypeContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 504;
                this.relationType();
                this.state = 505;
                this.match(DeduKtParser.ARROW);
                this.state = 506;
                this.typeExpr();
                }
                break;
            case 3:
                localContext = new NonFunctionTypeContext(localContext);
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 508;
                this.relationType();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public namedParam(): NamedParamContext {
        let localContext = new NamedParamContext(this.context, this.state);
        this.enterRule(localContext, 62, DeduKtParser.RULE_namedParam);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 511;
            this.binderName();
            this.state = 512;
            this.match(DeduKtParser.COLON);
            this.state = 513;
            this.typeExpr();
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public relationType(): RelationTypeContext {
        let localContext = new RelationTypeContext(this.context, this.state);
        this.enterRule(localContext, 64, DeduKtParser.RULE_relationType);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 515;
            this.sumType();
            this.state = 519;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 55, this.context) ) {
            case 1:
                {
                this.state = 516;
                this.relationOp();
                this.state = 517;
                this.sumType();
                }
                break;
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public relationOp(): RelationOpContext {
        let localContext = new RelationOpContext(this.context, this.state);
        this.enterRule(localContext, 66, DeduKtParser.RULE_relationOp);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 521;
            _la = this.tokenStream.LA(1);
            if(!(((((_la - 45)) & ~0x1F) === 0 && ((1 << (_la - 45)) & 12583431) !== 0))) {
            this.errorHandler.recoverInline(this);
            }
            else {
                this.errorHandler.reportMatch(this);
                this.consume();
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public sumType(): SumTypeContext {
        let localContext = new SumTypeContext(this.context, this.state);
        this.enterRule(localContext, 68, DeduKtParser.RULE_sumType);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 523;
            this.productType();
            this.state = 528;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 90) {
                {
                {
                this.state = 524;
                this.match(DeduKtParser.SYMBOL);
                this.state = 525;
                this.productType();
                }
                }
                this.state = 530;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public productType(): ProductTypeContext {
        let localContext = new ProductTypeContext(this.context, this.state);
        this.enterRule(localContext, 70, DeduKtParser.RULE_productType);
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 531;
            this.typeAtom();
            this.state = 536;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 57, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 532;
                    this.match(DeduKtParser.DOT);
                    this.state = 533;
                    this.typeAtom();
                    }
                    }
                }
                this.state = 538;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 57, this.context);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public typeAtom(): TypeAtomContext {
        let localContext = new TypeAtomContext(this.context, this.state);
        this.enterRule(localContext, 72, DeduKtParser.RULE_typeAtom);
        try {
            this.state = 554;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 60, this.context) ) {
            case 1:
                localContext = new GroupedTypeContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 539;
                this.match(DeduKtParser.LPAREN);
                this.state = 540;
                this.typeExpr();
                this.state = 541;
                this.match(DeduKtParser.RPAREN);
                }
                break;
            case 2:
                localContext = new UnitTypeContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 543;
                this.match(DeduKtParser.LPAREN);
                this.state = 544;
                this.match(DeduKtParser.RPAREN);
                }
                break;
            case 3:
                localContext = new NamedOrAppliedTypeContext(localContext);
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 545;
                this.qualifiedName();
                this.state = 547;
                this.errorHandler.sync(this);
                switch (this.interpreter.adaptivePredict(this.tokenStream, 58, this.context) ) {
                case 1:
                    {
                    this.state = 546;
                    this.typeArgs();
                    }
                    break;
                }
                this.state = 550;
                this.errorHandler.sync(this);
                switch (this.interpreter.adaptivePredict(this.tokenStream, 59, this.context) ) {
                case 1:
                    {
                    this.state = 549;
                    this.callArgs();
                    }
                    break;
                }
                }
                break;
            case 4:
                localContext = new LiteralTypeIndexContext(localContext);
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 552;
                this.literal();
                }
                break;
            case 5:
                localContext = new StructuralContextTypeContext(localContext);
                this.enterOuterAlt(localContext, 5);
                {
                this.state = 553;
                this.block();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public typeArgs(): TypeArgsContext {
        let localContext = new TypeArgsContext(this.context, this.state);
        this.enterRule(localContext, 74, DeduKtParser.RULE_typeArgs);
        let _la: number;
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 556;
            this.match(DeduKtParser.LANGLE);
            this.state = 557;
            this.typeArg();
            this.state = 562;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 61, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 558;
                    this.match(DeduKtParser.COMMA);
                    this.state = 559;
                    this.typeArg();
                    }
                    }
                }
                this.state = 564;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 61, this.context);
            }
            this.state = 566;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 52) {
                {
                this.state = 565;
                this.match(DeduKtParser.COMMA);
                }
            }

            this.state = 568;
            this.match(DeduKtParser.RANGLE);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public typeArg(): TypeArgContext {
        let localContext = new TypeArgContext(this.context, this.state);
        this.enterRule(localContext, 76, DeduKtParser.RULE_typeArg);
        let _la: number;
        try {
            this.state = 609;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 67, this.context) ) {
            case 1:
                localContext = new VarianceTypeArgContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 570;
                this.varianceModifier();
                this.state = 571;
                this.typeExpr();
                }
                break;
            case 2:
                localContext = new QuantifiedTypeArgContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 573;
                this.quantifiedProp();
                }
                break;
            case 3:
                localContext = new DependentArrowTypeArgContext(localContext);
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 574;
                this.match(DeduKtParser.LPAREN);
                this.state = 575;
                this.namedParam();
                this.state = 580;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 52) {
                    {
                    {
                    this.state = 576;
                    this.match(DeduKtParser.COMMA);
                    this.state = 577;
                    this.namedParam();
                    }
                    }
                    this.state = 582;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 583;
                this.match(DeduKtParser.RPAREN);
                this.state = 584;
                this.match(DeduKtParser.ARROW);
                this.state = 585;
                this.typeExpr();
                }
                break;
            case 4:
                localContext = new ProductTypeArgContext(localContext);
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 587;
                this.productType();
                this.state = 588;
                this.match(DeduKtParser.DOT);
                this.state = 589;
                this.typeAtom();
                this.state = 594;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 73) {
                    {
                    {
                    this.state = 590;
                    this.match(DeduKtParser.DOT);
                    this.state = 591;
                    this.typeAtom();
                    }
                    }
                    this.state = 596;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                }
                break;
            case 5:
                localContext = new EffectTypeArgContext(localContext);
                this.enterOuterAlt(localContext, 5);
                {
                this.state = 598;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                do {
                    {
                    {
                    this.state = 597;
                    this.annotation();
                    }
                    }
                    this.state = 600;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                } while (_la === 56);
                this.state = 602;
                this.functionType();
                }
                break;
            case 6:
                localContext = new UnresolvedOrArrowArgContext(localContext);
                this.enterOuterAlt(localContext, 6);
                {
                this.state = 604;
                this.typeArgExpr();
                this.state = 607;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 38) {
                    {
                    this.state = 605;
                    this.match(DeduKtParser.ARROW);
                    this.state = 606;
                    this.typeExpr();
                    }
                }

                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public typeArgExpr(): TypeArgExprContext {
        let localContext = new TypeArgExprContext(this.context, this.state);
        this.enterRule(localContext, 78, DeduKtParser.RULE_typeArgExpr);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 611;
            this.juxtaChain();
            this.state = 620;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 90) {
                {
                {
                this.state = 613;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                do {
                    {
                    {
                    this.state = 612;
                    this.match(DeduKtParser.SYMBOL);
                    }
                    }
                    this.state = 615;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                } while (_la === 90);
                this.state = 617;
                this.juxtaChain();
                }
                }
                this.state = 622;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public expr(): ExprContext {
        let localContext = new ExprContext(this.context, this.state);
        this.enterRule(localContext, 80, DeduKtParser.RULE_expr);
        try {
            this.state = 625;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 70, this.context) ) {
            case 1:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 623;
                this.inspectionExpr();
                }
                break;
            case 2:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 624;
                this.operatorChain();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public inspectionExpr(): InspectionExprContext {
        let localContext = new InspectionExprContext(this.context, this.state);
        this.enterRule(localContext, 82, DeduKtParser.RULE_inspectionExpr);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 627;
            this.operatorToken();
            this.state = 628;
            _la = this.tokenStream.LA(1);
            if(!(_la === 42 || _la === 57)) {
            this.errorHandler.recoverInline(this);
            }
            else {
                this.errorHandler.reportMatch(this);
                this.consume();
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public operatorChain(): OperatorChainContext {
        let localContext = new OperatorChainContext(this.context, this.state);
        this.enterRule(localContext, 84, DeduKtParser.RULE_operatorChain);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 630;
            this.chainSegment();
            this.state = 635;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 58) {
                {
                {
                this.state = 631;
                this.match(DeduKtParser.BACKTICK);
                this.state = 632;
                this.chainSegment();
                }
                }
                this.state = 637;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public chainSegment(): ChainSegmentContext {
        let localContext = new ChainSegmentContext(this.context, this.state);
        this.enterRule(localContext, 86, DeduKtParser.RULE_chainSegment);
        let _la: number;
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 641;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 72, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 638;
                    this.operatorToken();
                    }
                    }
                }
                this.state = 643;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 72, this.context);
            }
            this.state = 644;
            this.juxtaChain();
            this.state = 650;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 73, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 645;
                    this.chainSeparator();
                    this.state = 646;
                    this.juxtaChain();
                    }
                    }
                }
                this.state = 652;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 73, this.context);
            }
            this.state = 656;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (((((_la - 45)) & ~0x1F) === 0 && ((1 << (_la - 45)) & 12583487) !== 0) || _la === 87 || _la === 90) {
                {
                {
                this.state = 653;
                this.operatorToken();
                }
                }
                this.state = 658;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public chainSeparator(): ChainSeparatorContext {
        let localContext = new ChainSeparatorContext(this.context, this.state);
        this.enterRule(localContext, 88, DeduKtParser.RULE_chainSeparator);
        try {
            let alternative: number;
            this.state = 667;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.LE:
            case DeduKtParser.GE:
            case DeduKtParser.NEQ:
            case DeduKtParser.EQEQ:
            case DeduKtParser.AND_AND:
            case DeduKtParser.OR_OR:
            case DeduKtParser.EQ:
            case DeduKtParser.LANGLE:
            case DeduKtParser.RANGLE:
            case DeduKtParser.MACRO_SYM:
            case DeduKtParser.SYMBOL:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 660;
                this.errorHandler.sync(this);
                alternative = 1;
                do {
                    switch (alternative) {
                    case 1:
                        {
                        {
                        this.state = 659;
                        this.operatorToken();
                        }
                        }
                        break;
                    default:
                        throw new antlr.NoViableAltException(this);
                    }
                    this.state = 662;
                    this.errorHandler.sync(this);
                    alternative = this.interpreter.adaptivePredict(this.tokenStream, 75, this.context);
                } while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER);
                }
                break;
            case DeduKtParser.IS:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 664;
                this.match(DeduKtParser.IS);
                this.state = 665;
                this.typeExpr();
                }
                break;
            case DeduKtParser.IN:
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 666;
                this.match(DeduKtParser.IN);
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public juxtaChain(): JuxtaChainContext {
        let localContext = new JuxtaChainContext(this.context, this.state);
        this.enterRule(localContext, 90, DeduKtParser.RULE_juxtaChain);
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 670;
            this.errorHandler.sync(this);
            alternative = 1;
            do {
                switch (alternative) {
                case 1:
                    {
                    {
                    this.state = 669;
                    this.postfixExpr();
                    }
                    }
                    break;
                default:
                    throw new antlr.NoViableAltException(this);
                }
                this.state = 672;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 77, this.context);
            } while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public operatorToken(): OperatorTokenContext {
        let localContext = new OperatorTokenContext(this.context, this.state);
        this.enterRule(localContext, 92, DeduKtParser.RULE_operatorToken);
        let _la: number;
        try {
            this.state = 697;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.SYMBOL:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 674;
                this.match(DeduKtParser.SYMBOL);
                this.state = 678;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 43 || _la === 44) {
                    {
                    {
                    this.state = 675;
                    this.attachment();
                    }
                    }
                    this.state = 680;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                }
                break;
            case DeduKtParser.EQ:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 681;
                this.match(DeduKtParser.EQ);
                }
                break;
            case DeduKtParser.EQEQ:
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 682;
                this.match(DeduKtParser.EQEQ);
                }
                break;
            case DeduKtParser.NEQ:
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 683;
                this.match(DeduKtParser.NEQ);
                }
                break;
            case DeduKtParser.LE:
                this.enterOuterAlt(localContext, 5);
                {
                this.state = 684;
                this.match(DeduKtParser.LE);
                }
                break;
            case DeduKtParser.GE:
                this.enterOuterAlt(localContext, 6);
                {
                this.state = 685;
                this.match(DeduKtParser.GE);
                }
                break;
            case DeduKtParser.LANGLE:
                this.enterOuterAlt(localContext, 7);
                {
                this.state = 686;
                this.match(DeduKtParser.LANGLE);
                }
                break;
            case DeduKtParser.RANGLE:
                this.enterOuterAlt(localContext, 8);
                {
                this.state = 687;
                this.match(DeduKtParser.RANGLE);
                }
                break;
            case DeduKtParser.AND_AND:
                this.enterOuterAlt(localContext, 9);
                {
                this.state = 688;
                this.match(DeduKtParser.AND_AND);
                }
                break;
            case DeduKtParser.OR_OR:
                this.enterOuterAlt(localContext, 10);
                {
                this.state = 689;
                this.match(DeduKtParser.OR_OR);
                }
                break;
            case DeduKtParser.MACRO_SYM:
                this.enterOuterAlt(localContext, 11);
                {
                this.state = 690;
                this.match(DeduKtParser.MACRO_SYM);
                this.state = 694;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 43 || _la === 44) {
                    {
                    {
                    this.state = 691;
                    this.attachment();
                    }
                    }
                    this.state = 696;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public postfixExpr(): PostfixExprContext {
        let localContext = new PostfixExprContext(this.context, this.state);
        this.enterRule(localContext, 94, DeduKtParser.RULE_postfixExpr);
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 699;
            this.primaryExpr();
            this.state = 703;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 81, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 700;
                    this.postfixSuffix();
                    }
                    }
                }
                this.state = 705;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 81, this.context);
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public postfixSuffix(): PostfixSuffixContext {
        let localContext = new PostfixSuffixContext(this.context, this.state);
        this.enterRule(localContext, 96, DeduKtParser.RULE_postfixSuffix);
        try {
            this.state = 711;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.DOT_NAME:
                localContext = new MemberAccessSuffixContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 706;
                this.match(DeduKtParser.DOT_NAME);
                }
                break;
            case DeduKtParser.LANGLE:
                localContext = new TypeArgsSuffixContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 707;
                this.typeArgs();
                }
                break;
            case DeduKtParser.LBRACE:
                localContext = new CallArgsSuffixContext(localContext);
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 708;
                this.callArgs();
                }
                break;
            case DeduKtParser.LBRACK:
                localContext = new IndexAccessSuffixContext(localContext);
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 709;
                this.indexSuffix();
                }
                break;
            case DeduKtParser.SUBSCRIPT_OPEN:
            case DeduKtParser.SUPERSCRIPT_OPEN:
                localContext = new ScriptAttachmentSuffixContext(localContext);
                this.enterOuterAlt(localContext, 5);
                {
                this.state = 710;
                this.attachment();
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public attachment(): AttachmentContext {
        let localContext = new AttachmentContext(this.context, this.state);
        this.enterRule(localContext, 98, DeduKtParser.RULE_attachment);
        let _la: number;
        try {
            this.state = 723;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.SUBSCRIPT_OPEN:
                localContext = new SubscriptAttachmentContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 713;
                this.match(DeduKtParser.SUBSCRIPT_OPEN);
                this.state = 715;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3222284288) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2957500429) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                    {
                    this.state = 714;
                    this.argList();
                    }
                }

                this.state = 717;
                this.match(DeduKtParser.RBRACE);
                }
                break;
            case DeduKtParser.SUPERSCRIPT_OPEN:
                localContext = new SuperscriptAttachmentContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 718;
                this.match(DeduKtParser.SUPERSCRIPT_OPEN);
                this.state = 720;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3222284288) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2957500429) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                    {
                    this.state = 719;
                    this.argList();
                    }
                }

                this.state = 722;
                this.match(DeduKtParser.RBRACE);
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public indexSuffix(): IndexSuffixContext {
        let localContext = new IndexSuffixContext(this.context, this.state);
        this.enterRule(localContext, 100, DeduKtParser.RULE_indexSuffix);
        let _la: number;
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 725;
            this.match(DeduKtParser.LBRACK);
            this.state = 726;
            this.expr();
            this.state = 731;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 86, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 727;
                    this.match(DeduKtParser.COMMA);
                    this.state = 728;
                    this.expr();
                    }
                    }
                }
                this.state = 733;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 86, this.context);
            }
            this.state = 735;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 52) {
                {
                this.state = 734;
                this.match(DeduKtParser.COMMA);
                }
            }

            this.state = 737;
            this.match(DeduKtParser.RBRACK);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public callArgs(): CallArgsContext {
        let localContext = new CallArgsContext(this.context, this.state);
        this.enterRule(localContext, 102, DeduKtParser.RULE_callArgs);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 739;
            this.match(DeduKtParser.LBRACE);
            this.state = 741;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3222284288) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2957500429) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                {
                this.state = 740;
                this.argList();
                }
            }

            this.state = 743;
            this.match(DeduKtParser.RBRACE);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public argList(): ArgListContext {
        let localContext = new ArgListContext(this.context, this.state);
        this.enterRule(localContext, 104, DeduKtParser.RULE_argList);
        let _la: number;
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 745;
            this.callArg();
            this.state = 750;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 89, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 746;
                    this.match(DeduKtParser.COMMA);
                    this.state = 747;
                    this.callArg();
                    }
                    }
                }
                this.state = 752;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 89, this.context);
            }
            this.state = 754;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 52) {
                {
                this.state = 753;
                this.match(DeduKtParser.COMMA);
                }
            }

            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public callArg(): CallArgContext {
        let localContext = new CallArgContext(this.context, this.state);
        this.enterRule(localContext, 106, DeduKtParser.RULE_callArg);
        try {
            this.state = 760;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 91, this.context) ) {
            case 1:
                localContext = new NamedArgumentContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 756;
                this.match(DeduKtParser.IDENT);
                this.state = 757;
                this.match(DeduKtParser.WALRUS);
                this.state = 758;
                this.expr();
                }
                break;
            case 2:
                localContext = new PositionalArgumentContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 759;
                this.expr();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public primaryExpr(): PrimaryExprContext {
        let localContext = new PrimaryExprContext(this.context, this.state);
        this.enterRule(localContext, 108, DeduKtParser.RULE_primaryExpr);
        try {
            this.state = 779;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 92, this.context) ) {
            case 1:
                localContext = new AnonymousFuncPrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 762;
                this.anonymousFuncExpr();
                }
                break;
            case 2:
                localContext = new QuotePrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 763;
                this.quoteExpr();
                }
                break;
            case 3:
                localContext = new SplicePrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 764;
                this.spliceExpr();
                }
                break;
            case 4:
                localContext = new DoBlockPrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 765;
                this.doBlockExpr();
                }
                break;
            case 5:
                localContext = new CircumfixPrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 5);
                {
                this.state = 766;
                this.circumfixExpr();
                }
                break;
            case 6:
                localContext = new LiteralExprContext(localContext);
                this.enterOuterAlt(localContext, 6);
                {
                this.state = 767;
                this.literal();
                }
                break;
            case 7:
                localContext = new IdentExprContext(localContext);
                this.enterOuterAlt(localContext, 7);
                {
                this.state = 768;
                this.match(DeduKtParser.IDENT);
                }
                break;
            case 8:
                localContext = new PipePlaceholderExprContext(localContext);
                this.enterOuterAlt(localContext, 8);
                {
                this.state = 769;
                this.match(DeduKtParser.UNDERSCORE);
                }
                break;
            case 9:
                localContext = new MacroSymExprContext(localContext);
                this.enterOuterAlt(localContext, 9);
                {
                this.state = 770;
                this.match(DeduKtParser.MACRO_SYM);
                }
                break;
            case 10:
                localContext = new ParenExprContext(localContext);
                this.enterOuterAlt(localContext, 10);
                {
                this.state = 771;
                this.match(DeduKtParser.LPAREN);
                this.state = 772;
                this.expr();
                this.state = 773;
                this.match(DeduKtParser.RPAREN);
                }
                break;
            case 11:
                localContext = new BracePrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 11);
                {
                this.state = 775;
                this.braceExpr();
                }
                break;
            case 12:
                localContext = new IfPrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 12);
                {
                this.state = 776;
                this.ifExpr();
                }
                break;
            case 13:
                localContext = new WhenPrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 13);
                {
                this.state = 777;
                this.whenExpr();
                }
                break;
            case 14:
                localContext = new TryPrimaryExprContext(localContext);
                this.enterOuterAlt(localContext, 14);
                {
                this.state = 778;
                this.tryExpr();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public anonymousFuncExpr(): AnonymousFuncExprContext {
        let localContext = new AnonymousFuncExprContext(this.context, this.state);
        this.enterRule(localContext, 110, DeduKtParser.RULE_anonymousFuncExpr);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 781;
            this.match(DeduKtParser.LPAREN);
            this.state = 790;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 88 || _la === 89) {
                {
                this.state = 782;
                this.namedParam();
                this.state = 787;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 52) {
                    {
                    {
                    this.state = 783;
                    this.match(DeduKtParser.COMMA);
                    this.state = 784;
                    this.namedParam();
                    }
                    }
                    this.state = 789;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                }
            }

            this.state = 792;
            this.match(DeduKtParser.RPAREN);
            this.state = 793;
            this.match(DeduKtParser.ARROW);
            this.state = 794;
            this.typeExpr();
            this.state = 795;
            this.match(DeduKtParser.WALRUS);
            this.state = 796;
            this.block();
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public quoteExpr(): QuoteExprContext {
        let localContext = new QuoteExprContext(this.context, this.state);
        this.enterRule(localContext, 112, DeduKtParser.RULE_quoteExpr);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 798;
            this.match(DeduKtParser.QUOTE);
            this.state = 799;
            this.match(DeduKtParser.LBRACE);
            this.state = 800;
            this.expr();
            this.state = 801;
            this.match(DeduKtParser.RBRACE);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public spliceExpr(): SpliceExprContext {
        let localContext = new SpliceExprContext(this.context, this.state);
        this.enterRule(localContext, 114, DeduKtParser.RULE_spliceExpr);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 803;
            this.match(DeduKtParser.SPLICE);
            this.state = 804;
            this.match(DeduKtParser.LBRACE);
            this.state = 805;
            this.expr();
            this.state = 806;
            this.match(DeduKtParser.RBRACE);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public doBlockExpr(): DoBlockExprContext {
        let localContext = new DoBlockExprContext(this.context, this.state);
        this.enterRule(localContext, 116, DeduKtParser.RULE_doBlockExpr);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 808;
            this.match(DeduKtParser.DO);
            this.state = 809;
            this.block();
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public circumfixExpr(): CircumfixExprContext {
        let localContext = new CircumfixExprContext(this.context, this.state);
        this.enterRule(localContext, 118, DeduKtParser.RULE_circumfixExpr);
        let _la: number;
        try {
            this.state = 830;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.PIPE:
                localContext = new BarCircumfixContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 811;
                this.match(DeduKtParser.PIPE);
                this.state = 812;
                this.expr();
                this.state = 813;
                this.match(DeduKtParser.PIPE);
                }
                break;
            case DeduKtParser.NORM_DELIM:
                localContext = new NormCircumfixContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 815;
                this.match(DeduKtParser.NORM_DELIM);
                this.state = 816;
                this.expr();
                this.state = 817;
                this.match(DeduKtParser.NORM_DELIM);
                }
                break;
            case DeduKtParser.LANGLE_BRACK:
                localContext = new AngleCircumfixContext(localContext);
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 819;
                this.match(DeduKtParser.LANGLE_BRACK);
                this.state = 820;
                this.expr();
                this.state = 825;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 52) {
                    {
                    {
                    this.state = 821;
                    this.match(DeduKtParser.COMMA);
                    this.state = 822;
                    this.expr();
                    }
                    }
                    this.state = 827;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 828;
                this.match(DeduKtParser.RANGLE_BRACK);
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public braceExpr(): BraceExprContext {
        let localContext = new BraceExprContext(this.context, this.state);
        this.enterRule(localContext, 120, DeduKtParser.RULE_braceExpr);
        try {
            this.state = 834;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 97, this.context) ) {
            case 1:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 832;
                this.block();
                }
                break;
            case 2:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 833;
                this.listLiteral();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public block(): BlockContext {
        let localContext = new BlockContext(this.context, this.state);
        this.enterRule(localContext, 122, DeduKtParser.RULE_block);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 836;
            this.match(DeduKtParser.LBRACE);
            this.state = 840;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3818713056) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2974277647) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                {
                {
                this.state = 837;
                this.statement();
                }
                }
                this.state = 842;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            this.state = 843;
            this.match(DeduKtParser.RBRACE);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public listLiteral(): ListLiteralContext {
        let localContext = new ListLiteralContext(this.context, this.state);
        this.enterRule(localContext, 124, DeduKtParser.RULE_listLiteral);
        let _la: number;
        try {
            let alternative: number;
            this.state = 866;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 102, this.context) ) {
            case 1:
                localContext = new EmptyListLiteralContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 845;
                this.match(DeduKtParser.LBRACE);
                this.state = 846;
                this.match(DeduKtParser.COMMA);
                this.state = 847;
                this.match(DeduKtParser.RBRACE);
                }
                break;
            case 2:
                localContext = new NonEmptyListLiteralContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 848;
                this.match(DeduKtParser.LBRACE);
                this.state = 849;
                this.expr();
                this.state = 850;
                this.match(DeduKtParser.COMMA);
                this.state = 862;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3222284288) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2957500429) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                    {
                    this.state = 851;
                    this.expr();
                    this.state = 856;
                    this.errorHandler.sync(this);
                    alternative = this.interpreter.adaptivePredict(this.tokenStream, 99, this.context);
                    while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                        if (alternative === 1) {
                            {
                            {
                            this.state = 852;
                            this.match(DeduKtParser.COMMA);
                            this.state = 853;
                            this.expr();
                            }
                            }
                        }
                        this.state = 858;
                        this.errorHandler.sync(this);
                        alternative = this.interpreter.adaptivePredict(this.tokenStream, 99, this.context);
                    }
                    this.state = 860;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                    if (_la === 52) {
                        {
                        this.state = 859;
                        this.match(DeduKtParser.COMMA);
                        }
                    }

                    }
                }

                this.state = 864;
                this.match(DeduKtParser.RBRACE);
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public ifExpr(): IfExprContext {
        let localContext = new IfExprContext(this.context, this.state);
        this.enterRule(localContext, 126, DeduKtParser.RULE_ifExpr);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 868;
            this.match(DeduKtParser.IF);
            this.state = 869;
            this.match(DeduKtParser.LPAREN);
            this.state = 870;
            this.expr();
            this.state = 871;
            this.match(DeduKtParser.RPAREN);
            this.state = 872;
            this.block();
            this.state = 878;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 12) {
                {
                this.state = 873;
                this.match(DeduKtParser.ELSE);
                this.state = 876;
                this.errorHandler.sync(this);
                switch (this.tokenStream.LA(1)) {
                case DeduKtParser.IF:
                    {
                    this.state = 874;
                    this.ifExpr();
                    }
                    break;
                case DeduKtParser.LBRACE:
                    {
                    this.state = 875;
                    this.block();
                    }
                    break;
                default:
                    throw new antlr.NoViableAltException(this);
                }
                }
            }

            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public whenExpr(): WhenExprContext {
        let localContext = new WhenExprContext(this.context, this.state);
        this.enterRule(localContext, 128, DeduKtParser.RULE_whenExpr);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 880;
            this.match(DeduKtParser.WHEN);
            this.state = 885;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 63) {
                {
                this.state = 881;
                this.match(DeduKtParser.LPAREN);
                this.state = 882;
                this.expr();
                this.state = 883;
                this.match(DeduKtParser.RPAREN);
                }
            }

            this.state = 887;
            this.match(DeduKtParser.LBRACE);
            this.state = 891;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3222484992) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2957500429) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                {
                {
                this.state = 888;
                this.whenBranch();
                }
                }
                this.state = 893;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            this.state = 894;
            this.match(DeduKtParser.RBRACE);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public whenBranch(): WhenBranchContext {
        let localContext = new WhenBranchContext(this.context, this.state);
        this.enterRule(localContext, 130, DeduKtParser.RULE_whenBranch);
        let _la: number;
        try {
            this.state = 923;
            this.errorHandler.sync(this);
            switch (this.tokenStream.LA(1)) {
            case DeduKtParser.IF:
            case DeduKtParser.WHEN:
            case DeduKtParser.IN:
            case DeduKtParser.IS:
            case DeduKtParser.TRY:
            case DeduKtParser.QUOTE:
            case DeduKtParser.SPLICE:
            case DeduKtParser.DO:
            case DeduKtParser.TRUE:
            case DeduKtParser.FALSE:
            case DeduKtParser.LE:
            case DeduKtParser.GE:
            case DeduKtParser.NEQ:
            case DeduKtParser.EQEQ:
            case DeduKtParser.AND_AND:
            case DeduKtParser.OR_OR:
            case DeduKtParser.EQ:
            case DeduKtParser.PIPE:
            case DeduKtParser.LBRACE:
            case DeduKtParser.LPAREN:
            case DeduKtParser.LANGLE:
            case DeduKtParser.RANGLE:
            case DeduKtParser.LANGLE_BRACK:
            case DeduKtParser.NORM_DELIM:
            case DeduKtParser.FLOAT_LITERAL:
            case DeduKtParser.HEX_LITERAL:
            case DeduKtParser.OCT_LITERAL:
            case DeduKtParser.BIN_LITERAL:
            case DeduKtParser.INT_LITERAL:
            case DeduKtParser.CHAR_LITERAL:
            case DeduKtParser.MULTILINE_STRING:
            case DeduKtParser.STRING_LITERAL:
            case DeduKtParser.MACRO_SYM:
            case DeduKtParser.UNDERSCORE:
            case DeduKtParser.IDENT:
            case DeduKtParser.SYMBOL:
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 896;
                this.pattern();
                this.state = 901;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                while (_la === 52) {
                    {
                    {
                    this.state = 897;
                    this.match(DeduKtParser.COMMA);
                    this.state = 898;
                    this.pattern();
                    }
                    }
                    this.state = 903;
                    this.errorHandler.sync(this);
                    _la = this.tokenStream.LA(1);
                }
                this.state = 906;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 11) {
                    {
                    this.state = 904;
                    this.match(DeduKtParser.IF);
                    this.state = 905;
                    this.expr();
                    }
                }

                this.state = 908;
                this.match(DeduKtParser.ARROW);
                this.state = 911;
                this.errorHandler.sync(this);
                switch (this.interpreter.adaptivePredict(this.tokenStream, 109, this.context) ) {
                case 1:
                    {
                    this.state = 909;
                    this.block();
                    }
                    break;
                case 2:
                    {
                    this.state = 910;
                    this.expr();
                    }
                    break;
                }
                this.state = 913;
                this.match(DeduKtParser.SEMI);
                }
                break;
            case DeduKtParser.ELSE:
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 915;
                this.match(DeduKtParser.ELSE);
                this.state = 916;
                this.match(DeduKtParser.ARROW);
                this.state = 919;
                this.errorHandler.sync(this);
                switch (this.interpreter.adaptivePredict(this.tokenStream, 110, this.context) ) {
                case 1:
                    {
                    this.state = 917;
                    this.block();
                    }
                    break;
                case 2:
                    {
                    this.state = 918;
                    this.expr();
                    }
                    break;
                }
                this.state = 921;
                this.match(DeduKtParser.SEMI);
                }
                break;
            default:
                throw new antlr.NoViableAltException(this);
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public pattern(): PatternContext {
        let localContext = new PatternContext(this.context, this.state);
        this.enterRule(localContext, 132, DeduKtParser.RULE_pattern);
        let _la: number;
        try {
            this.state = 940;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 113, this.context) ) {
            case 1:
                localContext = new WildcardPatternContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 925;
                this.match(DeduKtParser.UNDERSCORE);
                }
                break;
            case 2:
                localContext = new TypeTestPatternContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 926;
                this.match(DeduKtParser.IS);
                this.state = 927;
                this.typeExpr();
                }
                break;
            case 3:
                localContext = new RangeTestPatternContext(localContext);
                this.enterOuterAlt(localContext, 3);
                {
                this.state = 928;
                this.match(DeduKtParser.IN);
                this.state = 929;
                this.expr();
                }
                break;
            case 4:
                localContext = new DestructurePatternContext(localContext);
                this.enterOuterAlt(localContext, 4);
                {
                this.state = 930;
                this.qualifiedName();
                this.state = 931;
                this.match(DeduKtParser.LBRACE);
                this.state = 933;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if ((((_la) & ~0x1F) === 0 && ((1 << _la) & 3222480896) !== 0) || ((((_la - 32)) & ~0x1F) === 0 && ((1 << (_la - 32)) & 2957500429) !== 0) || ((((_la - 67)) & ~0x1F) === 0 && ((1 << (_la - 67)) & 15789975) !== 0)) {
                    {
                    this.state = 932;
                    this.patternList();
                    }
                }

                this.state = 935;
                this.match(DeduKtParser.RBRACE);
                }
                break;
            case 5:
                localContext = new LiteralPatternContext(localContext);
                this.enterOuterAlt(localContext, 5);
                {
                this.state = 937;
                this.literal();
                }
                break;
            case 6:
                localContext = new BinderOrConstPatternContext(localContext);
                this.enterOuterAlt(localContext, 6);
                {
                this.state = 938;
                this.match(DeduKtParser.IDENT);
                }
                break;
            case 7:
                localContext = new ExprPatternContext(localContext);
                this.enterOuterAlt(localContext, 7);
                {
                this.state = 939;
                this.expr();
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public patternList(): PatternListContext {
        let localContext = new PatternListContext(this.context, this.state);
        this.enterRule(localContext, 134, DeduKtParser.RULE_patternList);
        let _la: number;
        try {
            let alternative: number;
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 942;
            this.pattern();
            this.state = 947;
            this.errorHandler.sync(this);
            alternative = this.interpreter.adaptivePredict(this.tokenStream, 114, this.context);
            while (alternative !== 2 && alternative !== antlr.ATN.INVALID_ALT_NUMBER) {
                if (alternative === 1) {
                    {
                    {
                    this.state = 943;
                    this.match(DeduKtParser.COMMA);
                    this.state = 944;
                    this.pattern();
                    }
                    }
                }
                this.state = 949;
                this.errorHandler.sync(this);
                alternative = this.interpreter.adaptivePredict(this.tokenStream, 114, this.context);
            }
            this.state = 951;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 52) {
                {
                this.state = 950;
                this.match(DeduKtParser.COMMA);
                }
            }

            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public loopStatement(): LoopStatementContext {
        let localContext = new LoopStatementContext(this.context, this.state);
        this.enterRule(localContext, 136, DeduKtParser.RULE_loopStatement);
        let _la: number;
        try {
            this.state = 981;
            this.errorHandler.sync(this);
            switch (this.interpreter.adaptivePredict(this.tokenStream, 119, this.context) ) {
            case 1:
                localContext = new WhileLoopContext(localContext);
                this.enterOuterAlt(localContext, 1);
                {
                this.state = 955;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 89) {
                    {
                    this.state = 953;
                    this.match(DeduKtParser.IDENT);
                    this.state = 954;
                    this.match(DeduKtParser.COLON);
                    }
                }

                this.state = 957;
                this.match(DeduKtParser.WHILE);
                this.state = 958;
                this.match(DeduKtParser.LPAREN);
                this.state = 959;
                this.expr();
                this.state = 960;
                this.match(DeduKtParser.RPAREN);
                this.state = 961;
                this.block();
                this.state = 962;
                this.match(DeduKtParser.SEMI);
                }
                break;
            case 2:
                localContext = new ForLoopContext(localContext);
                this.enterOuterAlt(localContext, 2);
                {
                this.state = 966;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 89) {
                    {
                    this.state = 964;
                    this.match(DeduKtParser.IDENT);
                    this.state = 965;
                    this.match(DeduKtParser.COLON);
                    }
                }

                this.state = 968;
                this.match(DeduKtParser.FOR);
                this.state = 969;
                this.match(DeduKtParser.LPAREN);
                this.state = 970;
                this.binderName();
                this.state = 973;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
                if (_la === 53) {
                    {
                    this.state = 971;
                    this.match(DeduKtParser.COLON);
                    this.state = 972;
                    this.typeExpr();
                    }
                }

                this.state = 975;
                this.match(DeduKtParser.IN);
                this.state = 976;
                this.expr();
                this.state = 977;
                this.match(DeduKtParser.RPAREN);
                this.state = 978;
                this.block();
                this.state = 979;
                this.match(DeduKtParser.SEMI);
                }
                break;
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public tryExpr(): TryExprContext {
        let localContext = new TryExprContext(this.context, this.state);
        this.enterRule(localContext, 138, DeduKtParser.RULE_tryExpr);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 983;
            this.match(DeduKtParser.TRY);
            this.state = 984;
            this.block();
            this.state = 988;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            while (_la === 21) {
                {
                {
                this.state = 985;
                this.catchClause();
                }
                }
                this.state = 990;
                this.errorHandler.sync(this);
                _la = this.tokenStream.LA(1);
            }
            this.state = 992;
            this.errorHandler.sync(this);
            _la = this.tokenStream.LA(1);
            if (_la === 22) {
                {
                this.state = 991;
                this.finallyClause();
                }
            }

            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public catchClause(): CatchClauseContext {
        let localContext = new CatchClauseContext(this.context, this.state);
        this.enterRule(localContext, 140, DeduKtParser.RULE_catchClause);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 994;
            this.match(DeduKtParser.CATCH);
            this.state = 995;
            this.match(DeduKtParser.LPAREN);
            this.state = 996;
            this.binderName();
            this.state = 997;
            this.match(DeduKtParser.COLON);
            this.state = 998;
            this.typeExpr();
            this.state = 999;
            this.match(DeduKtParser.RPAREN);
            this.state = 1000;
            this.block();
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public finallyClause(): FinallyClauseContext {
        let localContext = new FinallyClauseContext(this.context, this.state);
        this.enterRule(localContext, 142, DeduKtParser.RULE_finallyClause);
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 1002;
            this.match(DeduKtParser.FINALLY);
            this.state = 1003;
            this.block();
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }
    public literal(): LiteralContext {
        let localContext = new LiteralContext(this.context, this.state);
        this.enterRule(localContext, 144, DeduKtParser.RULE_literal);
        let _la: number;
        try {
            this.enterOuterAlt(localContext, 1);
            {
            this.state = 1005;
            _la = this.tokenStream.LA(1);
            if(!(_la === 34 || _la === 35 || ((((_la - 74)) & ~0x1F) === 0 && ((1 << (_la - 74)) & 479) !== 0))) {
            this.errorHandler.recoverInline(this);
            }
            else {
                this.errorHandler.reportMatch(this);
                this.consume();
            }
            }
        }
        catch (re) {
            if (re instanceof antlr.RecognitionException) {
                this.errorHandler.reportError(this, re);
                this.errorHandler.recover(this, re);
            } else {
                throw re;
            }
        }
        finally {
            this.exitRule();
        }
        return localContext;
    }

    public static readonly _serializedATN: number[] = [
        4,1,90,1008,2,0,7,0,2,1,7,1,2,2,7,2,2,3,7,3,2,4,7,4,2,5,7,5,2,6,
        7,6,2,7,7,7,2,8,7,8,2,9,7,9,2,10,7,10,2,11,7,11,2,12,7,12,2,13,7,
        13,2,14,7,14,2,15,7,15,2,16,7,16,2,17,7,17,2,18,7,18,2,19,7,19,2,
        20,7,20,2,21,7,21,2,22,7,22,2,23,7,23,2,24,7,24,2,25,7,25,2,26,7,
        26,2,27,7,27,2,28,7,28,2,29,7,29,2,30,7,30,2,31,7,31,2,32,7,32,2,
        33,7,33,2,34,7,34,2,35,7,35,2,36,7,36,2,37,7,37,2,38,7,38,2,39,7,
        39,2,40,7,40,2,41,7,41,2,42,7,42,2,43,7,43,2,44,7,44,2,45,7,45,2,
        46,7,46,2,47,7,47,2,48,7,48,2,49,7,49,2,50,7,50,2,51,7,51,2,52,7,
        52,2,53,7,53,2,54,7,54,2,55,7,55,2,56,7,56,2,57,7,57,2,58,7,58,2,
        59,7,59,2,60,7,60,2,61,7,61,2,62,7,62,2,63,7,63,2,64,7,64,2,65,7,
        65,2,66,7,66,2,67,7,67,2,68,7,68,2,69,7,69,2,70,7,70,2,71,7,71,2,
        72,7,72,1,0,5,0,148,8,0,10,0,12,0,151,9,0,1,0,1,0,1,1,1,1,3,1,157,
        8,1,1,1,3,1,160,8,1,1,2,1,2,1,2,1,2,1,3,1,3,5,3,168,8,3,10,3,12,
        3,171,9,3,1,4,1,4,5,4,175,8,4,10,4,12,4,178,9,4,1,4,1,4,5,4,182,
        8,4,10,4,12,4,185,9,4,1,4,1,4,5,4,189,8,4,10,4,12,4,192,9,4,1,4,
        1,4,5,4,196,8,4,10,4,12,4,199,9,4,1,4,1,4,5,4,203,8,4,10,4,12,4,
        206,9,4,1,4,1,4,5,4,210,8,4,10,4,12,4,213,9,4,1,4,1,4,5,4,217,8,
        4,10,4,12,4,220,9,4,1,4,1,4,5,4,224,8,4,10,4,12,4,227,9,4,1,4,1,
        4,5,4,231,8,4,10,4,12,4,234,9,4,1,4,1,4,5,4,238,8,4,10,4,12,4,241,
        9,4,1,4,1,4,5,4,245,8,4,10,4,12,4,248,9,4,1,4,3,4,251,8,4,1,5,1,
        5,1,5,5,5,256,8,5,10,5,12,5,259,9,5,1,5,1,5,1,5,1,6,5,6,265,8,6,
        10,6,12,6,268,9,6,1,6,1,6,5,6,272,8,6,10,6,12,6,275,9,6,1,6,1,6,
        5,6,279,8,6,10,6,12,6,282,9,6,1,6,1,6,5,6,286,8,6,10,6,12,6,289,
        9,6,1,6,3,6,292,8,6,1,7,3,7,295,8,7,1,7,1,7,1,7,1,7,1,8,3,8,302,
        8,8,1,8,1,8,3,8,306,8,8,1,8,1,8,1,8,1,8,1,8,1,8,1,8,1,8,3,8,316,
        8,8,1,8,1,8,1,9,3,9,321,8,9,1,9,1,9,1,9,1,9,1,10,3,10,328,8,10,1,
        10,3,10,331,8,10,1,10,3,10,334,8,10,1,10,1,10,1,10,1,10,1,10,1,11,
        3,11,342,8,11,1,11,3,11,345,8,11,1,11,3,11,348,8,11,1,11,1,11,1,
        11,1,12,1,12,1,12,1,12,1,12,1,13,1,13,1,13,5,13,361,8,13,10,13,12,
        13,364,9,13,1,14,1,14,3,14,368,8,14,1,14,1,14,1,15,1,15,1,15,1,15,
        3,15,376,8,15,1,15,1,15,1,15,1,15,1,15,3,15,383,8,15,1,15,1,15,1,
        15,1,15,1,15,3,15,390,8,15,1,16,1,16,1,16,1,17,1,17,1,17,3,17,398,
        8,17,1,18,1,18,3,18,402,8,18,1,18,5,18,405,8,18,10,18,12,18,408,
        9,18,1,19,1,19,3,19,412,8,19,1,19,4,19,415,8,19,11,19,12,19,416,
        1,20,1,20,1,20,5,20,422,8,20,10,20,12,20,425,9,20,1,21,1,21,1,22,
        1,22,1,22,1,22,5,22,433,8,22,10,22,12,22,436,9,22,1,22,3,22,439,
        8,22,1,22,1,22,1,23,3,23,444,8,23,1,23,1,23,5,23,448,8,23,10,23,
        12,23,451,9,23,1,24,1,24,1,25,1,25,1,25,1,26,1,26,1,27,1,27,1,27,
        5,27,463,8,27,10,27,12,27,466,9,27,1,28,1,28,5,28,470,8,28,10,28,
        12,28,473,9,28,1,28,3,28,476,8,28,1,29,1,29,1,29,1,29,1,29,5,29,
        483,8,29,10,29,12,29,486,9,29,1,29,1,29,1,29,1,29,1,30,1,30,1,30,
        1,30,5,30,496,8,30,10,30,12,30,499,9,30,1,30,1,30,1,30,1,30,1,30,
        1,30,1,30,1,30,1,30,3,30,510,8,30,1,31,1,31,1,31,1,31,1,32,1,32,
        1,32,1,32,3,32,520,8,32,1,33,1,33,1,34,1,34,1,34,5,34,527,8,34,10,
        34,12,34,530,9,34,1,35,1,35,1,35,5,35,535,8,35,10,35,12,35,538,9,
        35,1,36,1,36,1,36,1,36,1,36,1,36,1,36,1,36,3,36,548,8,36,1,36,3,
        36,551,8,36,1,36,1,36,3,36,555,8,36,1,37,1,37,1,37,1,37,5,37,561,
        8,37,10,37,12,37,564,9,37,1,37,3,37,567,8,37,1,37,1,37,1,38,1,38,
        1,38,1,38,1,38,1,38,1,38,1,38,5,38,579,8,38,10,38,12,38,582,9,38,
        1,38,1,38,1,38,1,38,1,38,1,38,1,38,1,38,1,38,5,38,593,8,38,10,38,
        12,38,596,9,38,1,38,4,38,599,8,38,11,38,12,38,600,1,38,1,38,1,38,
        1,38,1,38,3,38,608,8,38,3,38,610,8,38,1,39,1,39,4,39,614,8,39,11,
        39,12,39,615,1,39,5,39,619,8,39,10,39,12,39,622,9,39,1,40,1,40,3,
        40,626,8,40,1,41,1,41,1,41,1,42,1,42,1,42,5,42,634,8,42,10,42,12,
        42,637,9,42,1,43,5,43,640,8,43,10,43,12,43,643,9,43,1,43,1,43,1,
        43,1,43,5,43,649,8,43,10,43,12,43,652,9,43,1,43,5,43,655,8,43,10,
        43,12,43,658,9,43,1,44,4,44,661,8,44,11,44,12,44,662,1,44,1,44,1,
        44,3,44,668,8,44,1,45,4,45,671,8,45,11,45,12,45,672,1,46,1,46,5,
        46,677,8,46,10,46,12,46,680,9,46,1,46,1,46,1,46,1,46,1,46,1,46,1,
        46,1,46,1,46,1,46,1,46,5,46,693,8,46,10,46,12,46,696,9,46,3,46,698,
        8,46,1,47,1,47,5,47,702,8,47,10,47,12,47,705,9,47,1,48,1,48,1,48,
        1,48,1,48,3,48,712,8,48,1,49,1,49,3,49,716,8,49,1,49,1,49,1,49,3,
        49,721,8,49,1,49,3,49,724,8,49,1,50,1,50,1,50,1,50,5,50,730,8,50,
        10,50,12,50,733,9,50,1,50,3,50,736,8,50,1,50,1,50,1,51,1,51,3,51,
        742,8,51,1,51,1,51,1,52,1,52,1,52,5,52,749,8,52,10,52,12,52,752,
        9,52,1,52,3,52,755,8,52,1,53,1,53,1,53,1,53,3,53,761,8,53,1,54,1,
        54,1,54,1,54,1,54,1,54,1,54,1,54,1,54,1,54,1,54,1,54,1,54,1,54,1,
        54,1,54,1,54,3,54,780,8,54,1,55,1,55,1,55,1,55,5,55,786,8,55,10,
        55,12,55,789,9,55,3,55,791,8,55,1,55,1,55,1,55,1,55,1,55,1,55,1,
        56,1,56,1,56,1,56,1,56,1,57,1,57,1,57,1,57,1,57,1,58,1,58,1,58,1,
        59,1,59,1,59,1,59,1,59,1,59,1,59,1,59,1,59,1,59,1,59,1,59,5,59,824,
        8,59,10,59,12,59,827,9,59,1,59,1,59,3,59,831,8,59,1,60,1,60,3,60,
        835,8,60,1,61,1,61,5,61,839,8,61,10,61,12,61,842,9,61,1,61,1,61,
        1,62,1,62,1,62,1,62,1,62,1,62,1,62,1,62,1,62,5,62,855,8,62,10,62,
        12,62,858,9,62,1,62,3,62,861,8,62,3,62,863,8,62,1,62,1,62,3,62,867,
        8,62,1,63,1,63,1,63,1,63,1,63,1,63,1,63,1,63,3,63,877,8,63,3,63,
        879,8,63,1,64,1,64,1,64,1,64,1,64,3,64,886,8,64,1,64,1,64,5,64,890,
        8,64,10,64,12,64,893,9,64,1,64,1,64,1,65,1,65,1,65,5,65,900,8,65,
        10,65,12,65,903,9,65,1,65,1,65,3,65,907,8,65,1,65,1,65,1,65,3,65,
        912,8,65,1,65,1,65,1,65,1,65,1,65,1,65,3,65,920,8,65,1,65,1,65,3,
        65,924,8,65,1,66,1,66,1,66,1,66,1,66,1,66,1,66,1,66,3,66,934,8,66,
        1,66,1,66,1,66,1,66,1,66,3,66,941,8,66,1,67,1,67,1,67,5,67,946,8,
        67,10,67,12,67,949,9,67,1,67,3,67,952,8,67,1,68,1,68,3,68,956,8,
        68,1,68,1,68,1,68,1,68,1,68,1,68,1,68,1,68,1,68,3,68,967,8,68,1,
        68,1,68,1,68,1,68,1,68,3,68,974,8,68,1,68,1,68,1,68,1,68,1,68,1,
        68,3,68,982,8,68,1,69,1,69,1,69,5,69,987,8,69,10,69,12,69,990,9,
        69,1,69,3,69,993,8,69,1,70,1,70,1,70,1,70,1,70,1,70,1,70,1,70,1,
        71,1,71,1,71,1,72,1,72,1,72,0,0,73,0,2,4,6,8,10,12,14,16,18,20,22,
        24,26,28,30,32,34,36,38,40,42,44,46,48,50,52,54,56,58,60,62,64,66,
        68,70,72,74,76,78,80,82,84,86,88,90,92,94,96,98,100,102,104,106,
        108,110,112,114,116,118,120,122,124,126,128,130,132,134,136,138,
        140,142,144,0,9,1,0,8,9,1,0,24,25,1,0,88,89,2,0,16,16,26,26,2,0,
        39,41,53,53,1,0,27,28,3,0,45,47,54,54,67,68,2,0,42,42,57,57,3,0,
        34,35,74,78,80,82,1108,0,149,1,0,0,0,2,159,1,0,0,0,4,161,1,0,0,0,
        6,165,1,0,0,0,8,250,1,0,0,0,10,252,1,0,0,0,12,291,1,0,0,0,14,294,
        1,0,0,0,16,301,1,0,0,0,18,320,1,0,0,0,20,327,1,0,0,0,22,341,1,0,
        0,0,24,352,1,0,0,0,26,357,1,0,0,0,28,365,1,0,0,0,30,389,1,0,0,0,
        32,391,1,0,0,0,34,394,1,0,0,0,36,399,1,0,0,0,38,409,1,0,0,0,40,418,
        1,0,0,0,42,426,1,0,0,0,44,428,1,0,0,0,46,443,1,0,0,0,48,452,1,0,
        0,0,50,454,1,0,0,0,52,457,1,0,0,0,54,459,1,0,0,0,56,475,1,0,0,0,
        58,477,1,0,0,0,60,509,1,0,0,0,62,511,1,0,0,0,64,515,1,0,0,0,66,521,
        1,0,0,0,68,523,1,0,0,0,70,531,1,0,0,0,72,554,1,0,0,0,74,556,1,0,
        0,0,76,609,1,0,0,0,78,611,1,0,0,0,80,625,1,0,0,0,82,627,1,0,0,0,
        84,630,1,0,0,0,86,641,1,0,0,0,88,667,1,0,0,0,90,670,1,0,0,0,92,697,
        1,0,0,0,94,699,1,0,0,0,96,711,1,0,0,0,98,723,1,0,0,0,100,725,1,0,
        0,0,102,739,1,0,0,0,104,745,1,0,0,0,106,760,1,0,0,0,108,779,1,0,
        0,0,110,781,1,0,0,0,112,798,1,0,0,0,114,803,1,0,0,0,116,808,1,0,
        0,0,118,830,1,0,0,0,120,834,1,0,0,0,122,836,1,0,0,0,124,866,1,0,
        0,0,126,868,1,0,0,0,128,880,1,0,0,0,130,923,1,0,0,0,132,940,1,0,
        0,0,134,942,1,0,0,0,136,981,1,0,0,0,138,983,1,0,0,0,140,994,1,0,
        0,0,142,1002,1,0,0,0,144,1005,1,0,0,0,146,148,3,2,1,0,147,146,1,
        0,0,0,148,151,1,0,0,0,149,147,1,0,0,0,149,150,1,0,0,0,150,152,1,
        0,0,0,151,149,1,0,0,0,152,153,5,0,0,1,153,1,1,0,0,0,154,156,3,122,
        61,0,155,157,5,51,0,0,156,155,1,0,0,0,156,157,1,0,0,0,157,160,1,
        0,0,0,158,160,3,8,4,0,159,154,1,0,0,0,159,158,1,0,0,0,160,3,1,0,
        0,0,161,162,5,5,0,0,162,163,3,6,3,0,163,164,5,51,0,0,164,5,1,0,0,
        0,165,169,5,89,0,0,166,168,5,72,0,0,167,166,1,0,0,0,168,171,1,0,
        0,0,169,167,1,0,0,0,169,170,1,0,0,0,170,7,1,0,0,0,171,169,1,0,0,
        0,172,251,3,4,2,0,173,175,3,34,17,0,174,173,1,0,0,0,175,178,1,0,
        0,0,176,174,1,0,0,0,176,177,1,0,0,0,177,179,1,0,0,0,178,176,1,0,
        0,0,179,251,3,10,5,0,180,182,3,34,17,0,181,180,1,0,0,0,182,185,1,
        0,0,0,183,181,1,0,0,0,183,184,1,0,0,0,184,186,1,0,0,0,185,183,1,
        0,0,0,186,251,3,14,7,0,187,189,3,34,17,0,188,187,1,0,0,0,189,192,
        1,0,0,0,190,188,1,0,0,0,190,191,1,0,0,0,191,193,1,0,0,0,192,190,
        1,0,0,0,193,251,3,18,9,0,194,196,3,34,17,0,195,194,1,0,0,0,196,199,
        1,0,0,0,197,195,1,0,0,0,197,198,1,0,0,0,198,200,1,0,0,0,199,197,
        1,0,0,0,200,251,3,20,10,0,201,203,3,34,17,0,202,201,1,0,0,0,203,
        206,1,0,0,0,204,202,1,0,0,0,204,205,1,0,0,0,205,207,1,0,0,0,206,
        204,1,0,0,0,207,251,3,22,11,0,208,210,3,34,17,0,209,208,1,0,0,0,
        210,213,1,0,0,0,211,209,1,0,0,0,211,212,1,0,0,0,212,214,1,0,0,0,
        213,211,1,0,0,0,214,251,3,24,12,0,215,217,3,34,17,0,216,215,1,0,
        0,0,217,220,1,0,0,0,218,216,1,0,0,0,218,219,1,0,0,0,219,221,1,0,
        0,0,220,218,1,0,0,0,221,251,3,28,14,0,222,224,3,34,17,0,223,222,
        1,0,0,0,224,227,1,0,0,0,225,223,1,0,0,0,225,226,1,0,0,0,226,228,
        1,0,0,0,227,225,1,0,0,0,228,251,3,136,68,0,229,231,3,34,17,0,230,
        229,1,0,0,0,231,234,1,0,0,0,232,230,1,0,0,0,232,233,1,0,0,0,233,
        235,1,0,0,0,234,232,1,0,0,0,235,251,3,30,15,0,236,238,3,34,17,0,
        237,236,1,0,0,0,238,241,1,0,0,0,239,237,1,0,0,0,239,240,1,0,0,0,
        240,242,1,0,0,0,241,239,1,0,0,0,242,251,3,32,16,0,243,245,3,34,17,
        0,244,243,1,0,0,0,245,248,1,0,0,0,246,244,1,0,0,0,246,247,1,0,0,
        0,247,249,1,0,0,0,248,246,1,0,0,0,249,251,3,16,8,0,250,172,1,0,0,
        0,250,176,1,0,0,0,250,183,1,0,0,0,250,190,1,0,0,0,250,197,1,0,0,
        0,250,204,1,0,0,0,250,211,1,0,0,0,250,218,1,0,0,0,250,225,1,0,0,
        0,250,232,1,0,0,0,250,239,1,0,0,0,250,246,1,0,0,0,251,9,1,0,0,0,
        252,253,5,7,0,0,253,257,5,61,0,0,254,256,3,12,6,0,255,254,1,0,0,
        0,256,259,1,0,0,0,257,255,1,0,0,0,257,258,1,0,0,0,258,260,1,0,0,
        0,259,257,1,0,0,0,260,261,5,62,0,0,261,262,5,51,0,0,262,11,1,0,0,
        0,263,265,3,34,17,0,264,263,1,0,0,0,265,268,1,0,0,0,266,264,1,0,
        0,0,266,267,1,0,0,0,267,269,1,0,0,0,268,266,1,0,0,0,269,292,3,14,
        7,0,270,272,3,34,17,0,271,270,1,0,0,0,272,275,1,0,0,0,273,271,1,
        0,0,0,273,274,1,0,0,0,274,276,1,0,0,0,275,273,1,0,0,0,276,292,3,
        20,10,0,277,279,3,34,17,0,278,277,1,0,0,0,279,282,1,0,0,0,280,278,
        1,0,0,0,280,281,1,0,0,0,281,283,1,0,0,0,282,280,1,0,0,0,283,292,
        3,22,11,0,284,286,3,34,17,0,285,284,1,0,0,0,286,289,1,0,0,0,287,
        285,1,0,0,0,287,288,1,0,0,0,288,290,1,0,0,0,289,287,1,0,0,0,290,
        292,3,16,8,0,291,266,1,0,0,0,291,273,1,0,0,0,291,280,1,0,0,0,291,
        287,1,0,0,0,292,13,1,0,0,0,293,295,5,7,0,0,294,293,1,0,0,0,294,295,
        1,0,0,0,295,296,1,0,0,0,296,297,5,6,0,0,297,298,3,80,40,0,298,299,
        5,51,0,0,299,15,1,0,0,0,300,302,5,7,0,0,301,300,1,0,0,0,301,302,
        1,0,0,0,302,303,1,0,0,0,303,305,5,33,0,0,304,306,3,44,22,0,305,304,
        1,0,0,0,305,306,1,0,0,0,306,307,1,0,0,0,307,308,3,94,47,0,308,309,
        5,54,0,0,309,315,3,84,42,0,310,311,5,11,0,0,311,312,5,63,0,0,312,
        313,3,80,40,0,313,314,5,64,0,0,314,316,1,0,0,0,315,310,1,0,0,0,315,
        316,1,0,0,0,316,317,1,0,0,0,317,318,5,51,0,0,318,17,1,0,0,0,319,
        321,5,7,0,0,320,319,1,0,0,0,320,321,1,0,0,0,321,322,1,0,0,0,322,
        323,5,29,0,0,323,324,3,38,19,0,324,325,5,51,0,0,325,19,1,0,0,0,326,
        328,5,7,0,0,327,326,1,0,0,0,327,328,1,0,0,0,328,330,1,0,0,0,329,
        331,7,0,0,0,330,329,1,0,0,0,330,331,1,0,0,0,331,333,1,0,0,0,332,
        334,7,1,0,0,333,332,1,0,0,0,333,334,1,0,0,0,334,335,1,0,0,0,335,
        336,3,36,18,0,336,337,5,36,0,0,337,338,3,80,40,0,338,339,5,51,0,
        0,339,21,1,0,0,0,340,342,5,7,0,0,341,340,1,0,0,0,341,342,1,0,0,0,
        342,344,1,0,0,0,343,345,5,9,0,0,344,343,1,0,0,0,344,345,1,0,0,0,
        345,347,1,0,0,0,346,348,7,1,0,0,347,346,1,0,0,0,347,348,1,0,0,0,
        348,349,1,0,0,0,349,350,3,38,19,0,350,351,5,51,0,0,351,23,1,0,0,
        0,352,353,3,26,13,0,353,354,5,37,0,0,354,355,3,80,40,0,355,356,5,
        51,0,0,356,25,1,0,0,0,357,362,5,89,0,0,358,361,5,72,0,0,359,361,
        3,100,50,0,360,358,1,0,0,0,360,359,1,0,0,0,361,364,1,0,0,0,362,360,
        1,0,0,0,362,363,1,0,0,0,363,27,1,0,0,0,364,362,1,0,0,0,365,367,5,
        10,0,0,366,368,3,80,40,0,367,366,1,0,0,0,367,368,1,0,0,0,368,369,
        1,0,0,0,369,370,5,51,0,0,370,29,1,0,0,0,371,375,5,18,0,0,372,373,
        5,61,0,0,373,374,5,89,0,0,374,376,5,62,0,0,375,372,1,0,0,0,375,376,
        1,0,0,0,376,377,1,0,0,0,377,390,5,51,0,0,378,382,5,19,0,0,379,380,
        5,61,0,0,380,381,5,89,0,0,381,383,5,62,0,0,382,379,1,0,0,0,382,383,
        1,0,0,0,383,384,1,0,0,0,384,390,5,51,0,0,385,386,5,23,0,0,386,387,
        3,80,40,0,387,388,5,51,0,0,388,390,1,0,0,0,389,371,1,0,0,0,389,378,
        1,0,0,0,389,385,1,0,0,0,390,31,1,0,0,0,391,392,3,80,40,0,392,393,
        5,51,0,0,393,33,1,0,0,0,394,395,5,56,0,0,395,397,5,89,0,0,396,398,
        3,102,51,0,397,396,1,0,0,0,397,398,1,0,0,0,398,35,1,0,0,0,399,401,
        3,40,20,0,400,402,3,44,22,0,401,400,1,0,0,0,401,402,1,0,0,0,402,
        406,1,0,0,0,403,405,3,50,25,0,404,403,1,0,0,0,405,408,1,0,0,0,406,
        404,1,0,0,0,406,407,1,0,0,0,407,37,1,0,0,0,408,406,1,0,0,0,409,411,
        3,40,20,0,410,412,3,44,22,0,411,410,1,0,0,0,411,412,1,0,0,0,412,
        414,1,0,0,0,413,415,3,50,25,0,414,413,1,0,0,0,415,416,1,0,0,0,416,
        414,1,0,0,0,416,417,1,0,0,0,417,39,1,0,0,0,418,423,3,42,21,0,419,
        420,5,52,0,0,420,422,3,42,21,0,421,419,1,0,0,0,422,425,1,0,0,0,423,
        421,1,0,0,0,423,424,1,0,0,0,424,41,1,0,0,0,425,423,1,0,0,0,426,427,
        7,2,0,0,427,43,1,0,0,0,428,429,5,67,0,0,429,434,3,46,23,0,430,431,
        5,52,0,0,431,433,3,46,23,0,432,430,1,0,0,0,433,436,1,0,0,0,434,432,
        1,0,0,0,434,435,1,0,0,0,435,438,1,0,0,0,436,434,1,0,0,0,437,439,
        5,52,0,0,438,437,1,0,0,0,438,439,1,0,0,0,439,440,1,0,0,0,440,441,
        5,68,0,0,441,45,1,0,0,0,442,444,3,48,24,0,443,442,1,0,0,0,443,444,
        1,0,0,0,444,445,1,0,0,0,445,449,3,40,20,0,446,448,3,50,25,0,447,
        446,1,0,0,0,448,451,1,0,0,0,449,447,1,0,0,0,449,450,1,0,0,0,450,
        47,1,0,0,0,451,449,1,0,0,0,452,453,7,3,0,0,453,49,1,0,0,0,454,455,
        3,52,26,0,455,456,3,54,27,0,456,51,1,0,0,0,457,458,7,4,0,0,458,53,
        1,0,0,0,459,464,3,56,28,0,460,461,5,55,0,0,461,463,3,56,28,0,462,
        460,1,0,0,0,463,466,1,0,0,0,464,462,1,0,0,0,464,465,1,0,0,0,465,
        55,1,0,0,0,466,464,1,0,0,0,467,476,3,58,29,0,468,470,3,34,17,0,469,
        468,1,0,0,0,470,473,1,0,0,0,471,469,1,0,0,0,471,472,1,0,0,0,472,
        474,1,0,0,0,473,471,1,0,0,0,474,476,3,60,30,0,475,467,1,0,0,0,475,
        471,1,0,0,0,476,57,1,0,0,0,477,478,7,5,0,0,478,479,5,63,0,0,479,
        484,3,62,31,0,480,481,5,52,0,0,481,483,3,62,31,0,482,480,1,0,0,0,
        483,486,1,0,0,0,484,482,1,0,0,0,484,485,1,0,0,0,485,487,1,0,0,0,
        486,484,1,0,0,0,487,488,5,64,0,0,488,489,5,52,0,0,489,490,3,56,28,
        0,490,59,1,0,0,0,491,492,5,63,0,0,492,497,3,62,31,0,493,494,5,52,
        0,0,494,496,3,62,31,0,495,493,1,0,0,0,496,499,1,0,0,0,497,495,1,
        0,0,0,497,498,1,0,0,0,498,500,1,0,0,0,499,497,1,0,0,0,500,501,5,
        64,0,0,501,502,5,38,0,0,502,503,3,56,28,0,503,510,1,0,0,0,504,505,
        3,64,32,0,505,506,5,38,0,0,506,507,3,56,28,0,507,510,1,0,0,0,508,
        510,3,64,32,0,509,491,1,0,0,0,509,504,1,0,0,0,509,508,1,0,0,0,510,
        61,1,0,0,0,511,512,3,42,21,0,512,513,5,53,0,0,513,514,3,56,28,0,
        514,63,1,0,0,0,515,519,3,68,34,0,516,517,3,66,33,0,517,518,3,68,
        34,0,518,520,1,0,0,0,519,516,1,0,0,0,519,520,1,0,0,0,520,65,1,0,
        0,0,521,522,7,6,0,0,522,67,1,0,0,0,523,528,3,70,35,0,524,525,5,90,
        0,0,525,527,3,70,35,0,526,524,1,0,0,0,527,530,1,0,0,0,528,526,1,
        0,0,0,528,529,1,0,0,0,529,69,1,0,0,0,530,528,1,0,0,0,531,536,3,72,
        36,0,532,533,5,73,0,0,533,535,3,72,36,0,534,532,1,0,0,0,535,538,
        1,0,0,0,536,534,1,0,0,0,536,537,1,0,0,0,537,71,1,0,0,0,538,536,1,
        0,0,0,539,540,5,63,0,0,540,541,3,56,28,0,541,542,5,64,0,0,542,555,
        1,0,0,0,543,544,5,63,0,0,544,555,5,64,0,0,545,547,3,6,3,0,546,548,
        3,74,37,0,547,546,1,0,0,0,547,548,1,0,0,0,548,550,1,0,0,0,549,551,
        3,102,51,0,550,549,1,0,0,0,550,551,1,0,0,0,551,555,1,0,0,0,552,555,
        3,144,72,0,553,555,3,122,61,0,554,539,1,0,0,0,554,543,1,0,0,0,554,
        545,1,0,0,0,554,552,1,0,0,0,554,553,1,0,0,0,555,73,1,0,0,0,556,557,
        5,67,0,0,557,562,3,76,38,0,558,559,5,52,0,0,559,561,3,76,38,0,560,
        558,1,0,0,0,561,564,1,0,0,0,562,560,1,0,0,0,562,563,1,0,0,0,563,
        566,1,0,0,0,564,562,1,0,0,0,565,567,5,52,0,0,566,565,1,0,0,0,566,
        567,1,0,0,0,567,568,1,0,0,0,568,569,5,68,0,0,569,75,1,0,0,0,570,
        571,3,48,24,0,571,572,3,56,28,0,572,610,1,0,0,0,573,610,3,58,29,
        0,574,575,5,63,0,0,575,580,3,62,31,0,576,577,5,52,0,0,577,579,3,
        62,31,0,578,576,1,0,0,0,579,582,1,0,0,0,580,578,1,0,0,0,580,581,
        1,0,0,0,581,583,1,0,0,0,582,580,1,0,0,0,583,584,5,64,0,0,584,585,
        5,38,0,0,585,586,3,56,28,0,586,610,1,0,0,0,587,588,3,70,35,0,588,
        589,5,73,0,0,589,594,3,72,36,0,590,591,5,73,0,0,591,593,3,72,36,
        0,592,590,1,0,0,0,593,596,1,0,0,0,594,592,1,0,0,0,594,595,1,0,0,
        0,595,610,1,0,0,0,596,594,1,0,0,0,597,599,3,34,17,0,598,597,1,0,
        0,0,599,600,1,0,0,0,600,598,1,0,0,0,600,601,1,0,0,0,601,602,1,0,
        0,0,602,603,3,60,30,0,603,610,1,0,0,0,604,607,3,78,39,0,605,606,
        5,38,0,0,606,608,3,56,28,0,607,605,1,0,0,0,607,608,1,0,0,0,608,610,
        1,0,0,0,609,570,1,0,0,0,609,573,1,0,0,0,609,574,1,0,0,0,609,587,
        1,0,0,0,609,598,1,0,0,0,609,604,1,0,0,0,610,77,1,0,0,0,611,620,3,
        90,45,0,612,614,5,90,0,0,613,612,1,0,0,0,614,615,1,0,0,0,615,613,
        1,0,0,0,615,616,1,0,0,0,616,617,1,0,0,0,617,619,3,90,45,0,618,613,
        1,0,0,0,619,622,1,0,0,0,620,618,1,0,0,0,620,621,1,0,0,0,621,79,1,
        0,0,0,622,620,1,0,0,0,623,626,3,82,41,0,624,626,3,84,42,0,625,623,
        1,0,0,0,625,624,1,0,0,0,626,81,1,0,0,0,627,628,3,92,46,0,628,629,
        7,7,0,0,629,83,1,0,0,0,630,635,3,86,43,0,631,632,5,58,0,0,632,634,
        3,86,43,0,633,631,1,0,0,0,634,637,1,0,0,0,635,633,1,0,0,0,635,636,
        1,0,0,0,636,85,1,0,0,0,637,635,1,0,0,0,638,640,3,92,46,0,639,638,
        1,0,0,0,640,643,1,0,0,0,641,639,1,0,0,0,641,642,1,0,0,0,642,644,
        1,0,0,0,643,641,1,0,0,0,644,650,3,90,45,0,645,646,3,88,44,0,646,
        647,3,90,45,0,647,649,1,0,0,0,648,645,1,0,0,0,649,652,1,0,0,0,650,
        648,1,0,0,0,650,651,1,0,0,0,651,656,1,0,0,0,652,650,1,0,0,0,653,
        655,3,92,46,0,654,653,1,0,0,0,655,658,1,0,0,0,656,654,1,0,0,0,656,
        657,1,0,0,0,657,87,1,0,0,0,658,656,1,0,0,0,659,661,3,92,46,0,660,
        659,1,0,0,0,661,662,1,0,0,0,662,660,1,0,0,0,662,663,1,0,0,0,663,
        668,1,0,0,0,664,665,5,17,0,0,665,668,3,56,28,0,666,668,5,16,0,0,
        667,660,1,0,0,0,667,664,1,0,0,0,667,666,1,0,0,0,668,89,1,0,0,0,669,
        671,3,94,47,0,670,669,1,0,0,0,671,672,1,0,0,0,672,670,1,0,0,0,672,
        673,1,0,0,0,673,91,1,0,0,0,674,678,5,90,0,0,675,677,3,98,49,0,676,
        675,1,0,0,0,677,680,1,0,0,0,678,676,1,0,0,0,678,679,1,0,0,0,679,
        698,1,0,0,0,680,678,1,0,0,0,681,698,5,54,0,0,682,698,5,48,0,0,683,
        698,5,47,0,0,684,698,5,45,0,0,685,698,5,46,0,0,686,698,5,67,0,0,
        687,698,5,68,0,0,688,698,5,49,0,0,689,698,5,50,0,0,690,694,5,87,
        0,0,691,693,3,98,49,0,692,691,1,0,0,0,693,696,1,0,0,0,694,692,1,
        0,0,0,694,695,1,0,0,0,695,698,1,0,0,0,696,694,1,0,0,0,697,674,1,
        0,0,0,697,681,1,0,0,0,697,682,1,0,0,0,697,683,1,0,0,0,697,684,1,
        0,0,0,697,685,1,0,0,0,697,686,1,0,0,0,697,687,1,0,0,0,697,688,1,
        0,0,0,697,689,1,0,0,0,697,690,1,0,0,0,698,93,1,0,0,0,699,703,3,108,
        54,0,700,702,3,96,48,0,701,700,1,0,0,0,702,705,1,0,0,0,703,701,1,
        0,0,0,703,704,1,0,0,0,704,95,1,0,0,0,705,703,1,0,0,0,706,712,5,72,
        0,0,707,712,3,74,37,0,708,712,3,102,51,0,709,712,3,100,50,0,710,
        712,3,98,49,0,711,706,1,0,0,0,711,707,1,0,0,0,711,708,1,0,0,0,711,
        709,1,0,0,0,711,710,1,0,0,0,712,97,1,0,0,0,713,715,5,43,0,0,714,
        716,3,104,52,0,715,714,1,0,0,0,715,716,1,0,0,0,716,717,1,0,0,0,717,
        724,5,62,0,0,718,720,5,44,0,0,719,721,3,104,52,0,720,719,1,0,0,0,
        720,721,1,0,0,0,721,722,1,0,0,0,722,724,5,62,0,0,723,713,1,0,0,0,
        723,718,1,0,0,0,724,99,1,0,0,0,725,726,5,65,0,0,726,731,3,80,40,
        0,727,728,5,52,0,0,728,730,3,80,40,0,729,727,1,0,0,0,730,733,1,0,
        0,0,731,729,1,0,0,0,731,732,1,0,0,0,732,735,1,0,0,0,733,731,1,0,
        0,0,734,736,5,52,0,0,735,734,1,0,0,0,735,736,1,0,0,0,736,737,1,0,
        0,0,737,738,5,66,0,0,738,101,1,0,0,0,739,741,5,61,0,0,740,742,3,
        104,52,0,741,740,1,0,0,0,741,742,1,0,0,0,742,743,1,0,0,0,743,744,
        5,62,0,0,744,103,1,0,0,0,745,750,3,106,53,0,746,747,5,52,0,0,747,
        749,3,106,53,0,748,746,1,0,0,0,749,752,1,0,0,0,750,748,1,0,0,0,750,
        751,1,0,0,0,751,754,1,0,0,0,752,750,1,0,0,0,753,755,5,52,0,0,754,
        753,1,0,0,0,754,755,1,0,0,0,755,105,1,0,0,0,756,757,5,89,0,0,757,
        758,5,36,0,0,758,761,3,80,40,0,759,761,3,80,40,0,760,756,1,0,0,0,
        760,759,1,0,0,0,761,107,1,0,0,0,762,780,3,110,55,0,763,780,3,112,
        56,0,764,780,3,114,57,0,765,780,3,116,58,0,766,780,3,118,59,0,767,
        780,3,144,72,0,768,780,5,89,0,0,769,780,5,88,0,0,770,780,5,87,0,
        0,771,772,5,63,0,0,772,773,3,80,40,0,773,774,5,64,0,0,774,780,1,
        0,0,0,775,780,3,120,60,0,776,780,3,126,63,0,777,780,3,128,64,0,778,
        780,3,138,69,0,779,762,1,0,0,0,779,763,1,0,0,0,779,764,1,0,0,0,779,
        765,1,0,0,0,779,766,1,0,0,0,779,767,1,0,0,0,779,768,1,0,0,0,779,
        769,1,0,0,0,779,770,1,0,0,0,779,771,1,0,0,0,779,775,1,0,0,0,779,
        776,1,0,0,0,779,777,1,0,0,0,779,778,1,0,0,0,780,109,1,0,0,0,781,
        790,5,63,0,0,782,787,3,62,31,0,783,784,5,52,0,0,784,786,3,62,31,
        0,785,783,1,0,0,0,786,789,1,0,0,0,787,785,1,0,0,0,787,788,1,0,0,
        0,788,791,1,0,0,0,789,787,1,0,0,0,790,782,1,0,0,0,790,791,1,0,0,
        0,791,792,1,0,0,0,792,793,5,64,0,0,793,794,5,38,0,0,794,795,3,56,
        28,0,795,796,5,36,0,0,796,797,3,122,61,0,797,111,1,0,0,0,798,799,
        5,30,0,0,799,800,5,61,0,0,800,801,3,80,40,0,801,802,5,62,0,0,802,
        113,1,0,0,0,803,804,5,31,0,0,804,805,5,61,0,0,805,806,3,80,40,0,
        806,807,5,62,0,0,807,115,1,0,0,0,808,809,5,32,0,0,809,810,3,122,
        61,0,810,117,1,0,0,0,811,812,5,60,0,0,812,813,3,80,40,0,813,814,
        5,60,0,0,814,831,1,0,0,0,815,816,5,71,0,0,816,817,3,80,40,0,817,
        818,5,71,0,0,818,831,1,0,0,0,819,820,5,69,0,0,820,825,3,80,40,0,
        821,822,5,52,0,0,822,824,3,80,40,0,823,821,1,0,0,0,824,827,1,0,0,
        0,825,823,1,0,0,0,825,826,1,0,0,0,826,828,1,0,0,0,827,825,1,0,0,
        0,828,829,5,70,0,0,829,831,1,0,0,0,830,811,1,0,0,0,830,815,1,0,0,
        0,830,819,1,0,0,0,831,119,1,0,0,0,832,835,3,122,61,0,833,835,3,124,
        62,0,834,832,1,0,0,0,834,833,1,0,0,0,835,121,1,0,0,0,836,840,5,61,
        0,0,837,839,3,8,4,0,838,837,1,0,0,0,839,842,1,0,0,0,840,838,1,0,
        0,0,840,841,1,0,0,0,841,843,1,0,0,0,842,840,1,0,0,0,843,844,5,62,
        0,0,844,123,1,0,0,0,845,846,5,61,0,0,846,847,5,52,0,0,847,867,5,
        62,0,0,848,849,5,61,0,0,849,850,3,80,40,0,850,862,5,52,0,0,851,856,
        3,80,40,0,852,853,5,52,0,0,853,855,3,80,40,0,854,852,1,0,0,0,855,
        858,1,0,0,0,856,854,1,0,0,0,856,857,1,0,0,0,857,860,1,0,0,0,858,
        856,1,0,0,0,859,861,5,52,0,0,860,859,1,0,0,0,860,861,1,0,0,0,861,
        863,1,0,0,0,862,851,1,0,0,0,862,863,1,0,0,0,863,864,1,0,0,0,864,
        865,5,62,0,0,865,867,1,0,0,0,866,845,1,0,0,0,866,848,1,0,0,0,867,
        125,1,0,0,0,868,869,5,11,0,0,869,870,5,63,0,0,870,871,3,80,40,0,
        871,872,5,64,0,0,872,878,3,122,61,0,873,876,5,12,0,0,874,877,3,126,
        63,0,875,877,3,122,61,0,876,874,1,0,0,0,876,875,1,0,0,0,877,879,
        1,0,0,0,878,873,1,0,0,0,878,879,1,0,0,0,879,127,1,0,0,0,880,885,
        5,13,0,0,881,882,5,63,0,0,882,883,3,80,40,0,883,884,5,64,0,0,884,
        886,1,0,0,0,885,881,1,0,0,0,885,886,1,0,0,0,886,887,1,0,0,0,887,
        891,5,61,0,0,888,890,3,130,65,0,889,888,1,0,0,0,890,893,1,0,0,0,
        891,889,1,0,0,0,891,892,1,0,0,0,892,894,1,0,0,0,893,891,1,0,0,0,
        894,895,5,62,0,0,895,129,1,0,0,0,896,901,3,132,66,0,897,898,5,52,
        0,0,898,900,3,132,66,0,899,897,1,0,0,0,900,903,1,0,0,0,901,899,1,
        0,0,0,901,902,1,0,0,0,902,906,1,0,0,0,903,901,1,0,0,0,904,905,5,
        11,0,0,905,907,3,80,40,0,906,904,1,0,0,0,906,907,1,0,0,0,907,908,
        1,0,0,0,908,911,5,38,0,0,909,912,3,122,61,0,910,912,3,80,40,0,911,
        909,1,0,0,0,911,910,1,0,0,0,912,913,1,0,0,0,913,914,5,51,0,0,914,
        924,1,0,0,0,915,916,5,12,0,0,916,919,5,38,0,0,917,920,3,122,61,0,
        918,920,3,80,40,0,919,917,1,0,0,0,919,918,1,0,0,0,920,921,1,0,0,
        0,921,922,5,51,0,0,922,924,1,0,0,0,923,896,1,0,0,0,923,915,1,0,0,
        0,924,131,1,0,0,0,925,941,5,88,0,0,926,927,5,17,0,0,927,941,3,56,
        28,0,928,929,5,16,0,0,929,941,3,80,40,0,930,931,3,6,3,0,931,933,
        5,61,0,0,932,934,3,134,67,0,933,932,1,0,0,0,933,934,1,0,0,0,934,
        935,1,0,0,0,935,936,5,62,0,0,936,941,1,0,0,0,937,941,3,144,72,0,
        938,941,5,89,0,0,939,941,3,80,40,0,940,925,1,0,0,0,940,926,1,0,0,
        0,940,928,1,0,0,0,940,930,1,0,0,0,940,937,1,0,0,0,940,938,1,0,0,
        0,940,939,1,0,0,0,941,133,1,0,0,0,942,947,3,132,66,0,943,944,5,52,
        0,0,944,946,3,132,66,0,945,943,1,0,0,0,946,949,1,0,0,0,947,945,1,
        0,0,0,947,948,1,0,0,0,948,951,1,0,0,0,949,947,1,0,0,0,950,952,5,
        52,0,0,951,950,1,0,0,0,951,952,1,0,0,0,952,135,1,0,0,0,953,954,5,
        89,0,0,954,956,5,53,0,0,955,953,1,0,0,0,955,956,1,0,0,0,956,957,
        1,0,0,0,957,958,5,14,0,0,958,959,5,63,0,0,959,960,3,80,40,0,960,
        961,5,64,0,0,961,962,3,122,61,0,962,963,5,51,0,0,963,982,1,0,0,0,
        964,965,5,89,0,0,965,967,5,53,0,0,966,964,1,0,0,0,966,967,1,0,0,
        0,967,968,1,0,0,0,968,969,5,15,0,0,969,970,5,63,0,0,970,973,3,42,
        21,0,971,972,5,53,0,0,972,974,3,56,28,0,973,971,1,0,0,0,973,974,
        1,0,0,0,974,975,1,0,0,0,975,976,5,16,0,0,976,977,3,80,40,0,977,978,
        5,64,0,0,978,979,3,122,61,0,979,980,5,51,0,0,980,982,1,0,0,0,981,
        955,1,0,0,0,981,966,1,0,0,0,982,137,1,0,0,0,983,984,5,20,0,0,984,
        988,3,122,61,0,985,987,3,140,70,0,986,985,1,0,0,0,987,990,1,0,0,
        0,988,986,1,0,0,0,988,989,1,0,0,0,989,992,1,0,0,0,990,988,1,0,0,
        0,991,993,3,142,71,0,992,991,1,0,0,0,992,993,1,0,0,0,993,139,1,0,
        0,0,994,995,5,21,0,0,995,996,5,63,0,0,996,997,3,42,21,0,997,998,
        5,53,0,0,998,999,3,56,28,0,999,1000,5,64,0,0,1000,1001,3,122,61,
        0,1001,141,1,0,0,0,1002,1003,5,22,0,0,1003,1004,3,122,61,0,1004,
        143,1,0,0,0,1005,1006,7,8,0,0,1006,145,1,0,0,0,122,149,156,159,169,
        176,183,190,197,204,211,218,225,232,239,246,250,257,266,273,280,
        287,291,294,301,305,315,320,327,330,333,341,344,347,360,362,367,
        375,382,389,397,401,406,411,416,423,434,438,443,449,464,471,475,
        484,497,509,519,528,536,547,550,554,562,566,580,594,600,607,609,
        615,620,625,635,641,650,656,662,667,672,678,694,697,703,711,715,
        720,723,731,735,741,750,754,760,779,787,790,825,830,834,840,856,
        860,862,866,876,878,885,891,901,906,911,919,923,933,940,947,951,
        955,966,973,981,988,992
    ];

    private static __ATN: antlr.ATN;
    public static get _ATN(): antlr.ATN {
        if (!DeduKtParser.__ATN) {
            DeduKtParser.__ATN = new antlr.ATNDeserializer().deserialize(DeduKtParser._serializedATN);
        }

        return DeduKtParser.__ATN;
    }


    private static readonly vocabulary = new antlr.Vocabulary(DeduKtParser.literalNames, DeduKtParser.symbolicNames, []);

    public override get vocabulary(): antlr.Vocabulary {
        return DeduKtParser.vocabulary;
    }

    private static readonly decisionsToDFA = DeduKtParser._ATN.decisionToState.map( (ds: antlr.DecisionState, index: number) => new antlr.DFA(ds, index) );
}

export class DeduktFileContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public EOF(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.EOF, 0)!;
    }
    public topItem(): TopItemContext[];
    public topItem(i: number): TopItemContext | null;
    public topItem(i?: number): TopItemContext[] | TopItemContext | null {
        if (i === undefined) {
            return this.getRuleContexts(TopItemContext);
        }

        return this.getRuleContext(i, TopItemContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_deduktFile;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterDeduktFile) {
             listener.enterDeduktFile(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitDeduktFile) {
             listener.exitDeduktFile(this);
        }
    }
}


export class TopItemContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_topItem;
    }
    public override copyFrom(ctx: TopItemContext): void {
        super.copyFrom(ctx);
    }
}
export class HeadedItemContext extends TopItemContext {
    public constructor(ctx: TopItemContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public statement(): StatementContext {
        return this.getRuleContext(0, StatementContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterHeadedItem) {
             listener.enterHeadedItem(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitHeadedItem) {
             listener.exitHeadedItem(this);
        }
    }
}
export class UnnamedContextContext extends TopItemContext {
    public constructor(ctx: TopItemContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public SEMI(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.SEMI, 0);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterUnnamedContext) {
             listener.enterUnnamedContext(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitUnnamedContext) {
             listener.exitUnnamedContext(this);
        }
    }
}


export class PackageStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public PACKAGE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.PACKAGE, 0)!;
    }
    public qualifiedName(): QualifiedNameContext {
        return this.getRuleContext(0, QualifiedNameContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_packageStatement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterPackageStatement) {
             listener.enterPackageStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitPackageStatement) {
             listener.exitPackageStatement(this);
        }
    }
}


export class QualifiedNameContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public IDENT(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IDENT, 0)!;
    }
    public DOT_NAME(): antlr.TerminalNode[];
    public DOT_NAME(i: number): antlr.TerminalNode | null;
    public DOT_NAME(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.DOT_NAME);
    	} else {
    		return this.getToken(DeduKtParser.DOT_NAME, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_qualifiedName;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterQualifiedName) {
             listener.enterQualifiedName(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitQualifiedName) {
             listener.exitQualifiedName(this);
        }
    }
}


export class StatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public packageStatement(): PackageStatementContext | null {
        return this.getRuleContext(0, PackageStatementContext);
    }
    public localBlock(): LocalBlockContext | null {
        return this.getRuleContext(0, LocalBlockContext);
    }
    public annotation(): AnnotationContext[];
    public annotation(i: number): AnnotationContext | null;
    public annotation(i?: number): AnnotationContext[] | AnnotationContext | null {
        if (i === undefined) {
            return this.getRuleContexts(AnnotationContext);
        }

        return this.getRuleContext(i, AnnotationContext);
    }
    public usingStatement(): UsingStatementContext | null {
        return this.getRuleContext(0, UsingStatementContext);
    }
    public axiomDeclaration(): AxiomDeclarationContext | null {
        return this.getRuleContext(0, AxiomDeclarationContext);
    }
    public definitionStatement(): DefinitionStatementContext | null {
        return this.getRuleContext(0, DefinitionStatementContext);
    }
    public abstractDeclaration(): AbstractDeclarationContext | null {
        return this.getRuleContext(0, AbstractDeclarationContext);
    }
    public mutationStatement(): MutationStatementContext | null {
        return this.getRuleContext(0, MutationStatementContext);
    }
    public returnStatement(): ReturnStatementContext | null {
        return this.getRuleContext(0, ReturnStatementContext);
    }
    public loopStatement(): LoopStatementContext | null {
        return this.getRuleContext(0, LoopStatementContext);
    }
    public jumpStatement(): JumpStatementContext | null {
        return this.getRuleContext(0, JumpStatementContext);
    }
    public expressionStatement(): ExpressionStatementContext | null {
        return this.getRuleContext(0, ExpressionStatementContext);
    }
    public notationDeclaration(): NotationDeclarationContext | null {
        return this.getRuleContext(0, NotationDeclarationContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_statement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterStatement) {
             listener.enterStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitStatement) {
             listener.exitStatement(this);
        }
    }
}


export class LocalBlockContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LOCAL(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LOCAL, 0)!;
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public localBlockItem(): LocalBlockItemContext[];
    public localBlockItem(i: number): LocalBlockItemContext | null;
    public localBlockItem(i?: number): LocalBlockItemContext[] | LocalBlockItemContext | null {
        if (i === undefined) {
            return this.getRuleContexts(LocalBlockItemContext);
        }

        return this.getRuleContext(i, LocalBlockItemContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_localBlock;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterLocalBlock) {
             listener.enterLocalBlock(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitLocalBlock) {
             listener.exitLocalBlock(this);
        }
    }
}


export class LocalBlockItemContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public usingStatement(): UsingStatementContext | null {
        return this.getRuleContext(0, UsingStatementContext);
    }
    public annotation(): AnnotationContext[];
    public annotation(i: number): AnnotationContext | null;
    public annotation(i?: number): AnnotationContext[] | AnnotationContext | null {
        if (i === undefined) {
            return this.getRuleContexts(AnnotationContext);
        }

        return this.getRuleContext(i, AnnotationContext);
    }
    public definitionStatement(): DefinitionStatementContext | null {
        return this.getRuleContext(0, DefinitionStatementContext);
    }
    public abstractDeclaration(): AbstractDeclarationContext | null {
        return this.getRuleContext(0, AbstractDeclarationContext);
    }
    public notationDeclaration(): NotationDeclarationContext | null {
        return this.getRuleContext(0, NotationDeclarationContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_localBlockItem;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterLocalBlockItem) {
             listener.enterLocalBlockItem(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitLocalBlockItem) {
             listener.exitLocalBlockItem(this);
        }
    }
}


export class UsingStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public USING(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.USING, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public LOCAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LOCAL, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_usingStatement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterUsingStatement) {
             listener.enterUsingStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitUsingStatement) {
             listener.exitUsingStatement(this);
        }
    }
}


export class NotationDeclarationContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public NOTATION(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.NOTATION, 0)!;
    }
    public postfixExpr(): PostfixExprContext {
        return this.getRuleContext(0, PostfixExprContext)!;
    }
    public EQ(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.EQ, 0)!;
    }
    public operatorChain(): OperatorChainContext {
        return this.getRuleContext(0, OperatorChainContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public LOCAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LOCAL, 0);
    }
    public genericParams(): GenericParamsContext | null {
        return this.getRuleContext(0, GenericParamsContext);
    }
    public IF(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IF, 0);
    }
    public LPAREN(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LPAREN, 0);
    }
    public expr(): ExprContext | null {
        return this.getRuleContext(0, ExprContext);
    }
    public RPAREN(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.RPAREN, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_notationDeclaration;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNotationDeclaration) {
             listener.enterNotationDeclaration(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNotationDeclaration) {
             listener.exitNotationDeclaration(this);
        }
    }
}


export class AxiomDeclarationContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public AXIOM(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.AXIOM, 0)!;
    }
    public headerWithConstraint(): HeaderWithConstraintContext {
        return this.getRuleContext(0, HeaderWithConstraintContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public LOCAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LOCAL, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_axiomDeclaration;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterAxiomDeclaration) {
             listener.enterAxiomDeclaration(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitAxiomDeclaration) {
             listener.exitAxiomDeclaration(this);
        }
    }
}


export class DefinitionStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public header(): HeaderContext {
        return this.getRuleContext(0, HeaderContext)!;
    }
    public WALRUS(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.WALRUS, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public LOCAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LOCAL, 0);
    }
    public LAZY(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LAZY, 0);
    }
    public MUT(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.MUT, 0);
    }
    public SEALED(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.SEALED, 0);
    }
    public ENUM(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.ENUM, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_definitionStatement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterDefinitionStatement) {
             listener.enterDefinitionStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitDefinitionStatement) {
             listener.exitDefinitionStatement(this);
        }
    }
}


export class AbstractDeclarationContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public headerWithConstraint(): HeaderWithConstraintContext {
        return this.getRuleContext(0, HeaderWithConstraintContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public LOCAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LOCAL, 0);
    }
    public MUT(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.MUT, 0);
    }
    public SEALED(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.SEALED, 0);
    }
    public ENUM(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.ENUM, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_abstractDeclaration;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterAbstractDeclaration) {
             listener.enterAbstractDeclaration(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitAbstractDeclaration) {
             listener.exitAbstractDeclaration(this);
        }
    }
}


export class MutationStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public assignableTarget(): AssignableTargetContext {
        return this.getRuleContext(0, AssignableTargetContext)!;
    }
    public MUT_ASSIGN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.MUT_ASSIGN, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_mutationStatement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterMutationStatement) {
             listener.enterMutationStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitMutationStatement) {
             listener.exitMutationStatement(this);
        }
    }
}


export class AssignableTargetContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public IDENT(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IDENT, 0)!;
    }
    public DOT_NAME(): antlr.TerminalNode[];
    public DOT_NAME(i: number): antlr.TerminalNode | null;
    public DOT_NAME(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.DOT_NAME);
    	} else {
    		return this.getToken(DeduKtParser.DOT_NAME, i);
    	}
    }
    public indexSuffix(): IndexSuffixContext[];
    public indexSuffix(i: number): IndexSuffixContext | null;
    public indexSuffix(i?: number): IndexSuffixContext[] | IndexSuffixContext | null {
        if (i === undefined) {
            return this.getRuleContexts(IndexSuffixContext);
        }

        return this.getRuleContext(i, IndexSuffixContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_assignableTarget;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterAssignableTarget) {
             listener.enterAssignableTarget(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitAssignableTarget) {
             listener.exitAssignableTarget(this);
        }
    }
}


export class ReturnStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public RETURN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RETURN, 0)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public expr(): ExprContext | null {
        return this.getRuleContext(0, ExprContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_returnStatement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterReturnStatement) {
             listener.enterReturnStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitReturnStatement) {
             listener.exitReturnStatement(this);
        }
    }
}


export class JumpStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public BREAK(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.BREAK, 0);
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public LBRACE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LBRACE, 0);
    }
    public IDENT(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IDENT, 0);
    }
    public RBRACE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.RBRACE, 0);
    }
    public CONTINUE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.CONTINUE, 0);
    }
    public THROW(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.THROW, 0);
    }
    public expr(): ExprContext | null {
        return this.getRuleContext(0, ExprContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_jumpStatement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterJumpStatement) {
             listener.enterJumpStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitJumpStatement) {
             listener.exitJumpStatement(this);
        }
    }
}


export class ExpressionStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_expressionStatement;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterExpressionStatement) {
             listener.enterExpressionStatement(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitExpressionStatement) {
             listener.exitExpressionStatement(this);
        }
    }
}


export class AnnotationContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public AT(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.AT, 0)!;
    }
    public IDENT(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IDENT, 0)!;
    }
    public callArgs(): CallArgsContext | null {
        return this.getRuleContext(0, CallArgsContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_annotation;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterAnnotation) {
             listener.enterAnnotation(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitAnnotation) {
             listener.exitAnnotation(this);
        }
    }
}


export class HeaderContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public nameList(): NameListContext {
        return this.getRuleContext(0, NameListContext)!;
    }
    public genericParams(): GenericParamsContext | null {
        return this.getRuleContext(0, GenericParamsContext);
    }
    public constraint(): ConstraintContext[];
    public constraint(i: number): ConstraintContext | null;
    public constraint(i?: number): ConstraintContext[] | ConstraintContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ConstraintContext);
        }

        return this.getRuleContext(i, ConstraintContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_header;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterHeader) {
             listener.enterHeader(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitHeader) {
             listener.exitHeader(this);
        }
    }
}


export class HeaderWithConstraintContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public nameList(): NameListContext {
        return this.getRuleContext(0, NameListContext)!;
    }
    public genericParams(): GenericParamsContext | null {
        return this.getRuleContext(0, GenericParamsContext);
    }
    public constraint(): ConstraintContext[];
    public constraint(i: number): ConstraintContext | null;
    public constraint(i?: number): ConstraintContext[] | ConstraintContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ConstraintContext);
        }

        return this.getRuleContext(i, ConstraintContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_headerWithConstraint;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterHeaderWithConstraint) {
             listener.enterHeaderWithConstraint(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitHeaderWithConstraint) {
             listener.exitHeaderWithConstraint(this);
        }
    }
}


export class NameListContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public binderName(): BinderNameContext[];
    public binderName(i: number): BinderNameContext | null;
    public binderName(i?: number): BinderNameContext[] | BinderNameContext | null {
        if (i === undefined) {
            return this.getRuleContexts(BinderNameContext);
        }

        return this.getRuleContext(i, BinderNameContext);
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_nameList;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNameList) {
             listener.enterNameList(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNameList) {
             listener.exitNameList(this);
        }
    }
}


export class BinderNameContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public IDENT(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IDENT, 0);
    }
    public UNDERSCORE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.UNDERSCORE, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_binderName;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterBinderName) {
             listener.enterBinderName(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitBinderName) {
             listener.exitBinderName(this);
        }
    }
}


export class GenericParamsContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LANGLE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LANGLE, 0)!;
    }
    public genericParam(): GenericParamContext[];
    public genericParam(i: number): GenericParamContext | null;
    public genericParam(i?: number): GenericParamContext[] | GenericParamContext | null {
        if (i === undefined) {
            return this.getRuleContexts(GenericParamContext);
        }

        return this.getRuleContext(i, GenericParamContext);
    }
    public RANGLE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RANGLE, 0)!;
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_genericParams;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterGenericParams) {
             listener.enterGenericParams(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitGenericParams) {
             listener.exitGenericParams(this);
        }
    }
}


export class GenericParamContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public nameList(): NameListContext {
        return this.getRuleContext(0, NameListContext)!;
    }
    public varianceModifier(): VarianceModifierContext | null {
        return this.getRuleContext(0, VarianceModifierContext);
    }
    public constraint(): ConstraintContext[];
    public constraint(i: number): ConstraintContext | null;
    public constraint(i?: number): ConstraintContext[] | ConstraintContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ConstraintContext);
        }

        return this.getRuleContext(i, ConstraintContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_genericParam;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterGenericParam) {
             listener.enterGenericParam(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitGenericParam) {
             listener.exitGenericParam(this);
        }
    }
}


export class VarianceModifierContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public IN(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IN, 0);
    }
    public OUT(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.OUT, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_varianceModifier;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterVarianceModifier) {
             listener.enterVarianceModifier(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitVarianceModifier) {
             listener.exitVarianceModifier(this);
        }
    }
}


export class ConstraintContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public constraintOp(): ConstraintOpContext {
        return this.getRuleContext(0, ConstraintOpContext)!;
    }
    public constraintList(): ConstraintListContext {
        return this.getRuleContext(0, ConstraintListContext)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_constraint;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterConstraint) {
             listener.enterConstraint(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitConstraint) {
             listener.exitConstraint(this);
        }
    }
}


export class ConstraintOpContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public COLON(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.COLON, 0);
    }
    public DOUBLE_COLON(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.DOUBLE_COLON, 0);
    }
    public SUBTYPE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.SUBTYPE, 0);
    }
    public SUPERTYPE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.SUPERTYPE, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_constraintOp;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterConstraintOp) {
             listener.enterConstraintOp(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitConstraintOp) {
             listener.exitConstraintOp(this);
        }
    }
}


export class ConstraintListContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public typeExpr(): TypeExprContext[];
    public typeExpr(i: number): TypeExprContext | null;
    public typeExpr(i?: number): TypeExprContext[] | TypeExprContext | null {
        if (i === undefined) {
            return this.getRuleContexts(TypeExprContext);
        }

        return this.getRuleContext(i, TypeExprContext);
    }
    public AMP(): antlr.TerminalNode[];
    public AMP(i: number): antlr.TerminalNode | null;
    public AMP(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.AMP);
    	} else {
    		return this.getToken(DeduKtParser.AMP, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_constraintList;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterConstraintList) {
             listener.enterConstraintList(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitConstraintList) {
             listener.exitConstraintList(this);
        }
    }
}


export class TypeExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public quantifiedProp(): QuantifiedPropContext | null {
        return this.getRuleContext(0, QuantifiedPropContext);
    }
    public functionType(): FunctionTypeContext | null {
        return this.getRuleContext(0, FunctionTypeContext);
    }
    public annotation(): AnnotationContext[];
    public annotation(i: number): AnnotationContext | null;
    public annotation(i?: number): AnnotationContext[] | AnnotationContext | null {
        if (i === undefined) {
            return this.getRuleContexts(AnnotationContext);
        }

        return this.getRuleContext(i, AnnotationContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_typeExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterTypeExpr) {
             listener.enterTypeExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitTypeExpr) {
             listener.exitTypeExpr(this);
        }
    }
}


export class QuantifiedPropContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public namedParam(): NamedParamContext[];
    public namedParam(i: number): NamedParamContext | null;
    public namedParam(i?: number): NamedParamContext[] | NamedParamContext | null {
        if (i === undefined) {
            return this.getRuleContexts(NamedParamContext);
        }

        return this.getRuleContext(i, NamedParamContext);
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public FORALL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.FORALL, 0);
    }
    public EXISTS(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.EXISTS, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_quantifiedProp;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterQuantifiedProp) {
             listener.enterQuantifiedProp(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitQuantifiedProp) {
             listener.exitQuantifiedProp(this);
        }
    }
}


export class FunctionTypeContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_functionType;
    }
    public override copyFrom(ctx: FunctionTypeContext): void {
        super.copyFrom(ctx);
    }
}
export class NonFunctionTypeContext extends FunctionTypeContext {
    public constructor(ctx: FunctionTypeContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public relationType(): RelationTypeContext {
        return this.getRuleContext(0, RelationTypeContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNonFunctionType) {
             listener.enterNonFunctionType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNonFunctionType) {
             listener.exitNonFunctionType(this);
        }
    }
}
export class DependentFunctionTypeContext extends FunctionTypeContext {
    public constructor(ctx: FunctionTypeContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public namedParam(): NamedParamContext[];
    public namedParam(i: number): NamedParamContext | null;
    public namedParam(i?: number): NamedParamContext[] | NamedParamContext | null {
        if (i === undefined) {
            return this.getRuleContexts(NamedParamContext);
        }

        return this.getRuleContext(i, NamedParamContext);
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public ARROW(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.ARROW, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterDependentFunctionType) {
             listener.enterDependentFunctionType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitDependentFunctionType) {
             listener.exitDependentFunctionType(this);
        }
    }
}
export class SimpleFunctionTypeContext extends FunctionTypeContext {
    public constructor(ctx: FunctionTypeContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public relationType(): RelationTypeContext {
        return this.getRuleContext(0, RelationTypeContext)!;
    }
    public ARROW(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.ARROW, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterSimpleFunctionType) {
             listener.enterSimpleFunctionType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitSimpleFunctionType) {
             listener.exitSimpleFunctionType(this);
        }
    }
}


export class NamedParamContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public binderName(): BinderNameContext {
        return this.getRuleContext(0, BinderNameContext)!;
    }
    public COLON(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.COLON, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_namedParam;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNamedParam) {
             listener.enterNamedParam(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNamedParam) {
             listener.exitNamedParam(this);
        }
    }
}


export class RelationTypeContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public sumType(): SumTypeContext[];
    public sumType(i: number): SumTypeContext | null;
    public sumType(i?: number): SumTypeContext[] | SumTypeContext | null {
        if (i === undefined) {
            return this.getRuleContexts(SumTypeContext);
        }

        return this.getRuleContext(i, SumTypeContext);
    }
    public relationOp(): RelationOpContext | null {
        return this.getRuleContext(0, RelationOpContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_relationType;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterRelationType) {
             listener.enterRelationType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitRelationType) {
             listener.exitRelationType(this);
        }
    }
}


export class RelationOpContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public EQ(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.EQ, 0);
    }
    public NEQ(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.NEQ, 0);
    }
    public LANGLE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LANGLE, 0);
    }
    public RANGLE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.RANGLE, 0);
    }
    public LE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LE, 0);
    }
    public GE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.GE, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_relationOp;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterRelationOp) {
             listener.enterRelationOp(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitRelationOp) {
             listener.exitRelationOp(this);
        }
    }
}


export class SumTypeContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public productType(): ProductTypeContext[];
    public productType(i: number): ProductTypeContext | null;
    public productType(i?: number): ProductTypeContext[] | ProductTypeContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ProductTypeContext);
        }

        return this.getRuleContext(i, ProductTypeContext);
    }
    public SYMBOL(): antlr.TerminalNode[];
    public SYMBOL(i: number): antlr.TerminalNode | null;
    public SYMBOL(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.SYMBOL);
    	} else {
    		return this.getToken(DeduKtParser.SYMBOL, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_sumType;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterSumType) {
             listener.enterSumType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitSumType) {
             listener.exitSumType(this);
        }
    }
}


export class ProductTypeContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public typeAtom(): TypeAtomContext[];
    public typeAtom(i: number): TypeAtomContext | null;
    public typeAtom(i?: number): TypeAtomContext[] | TypeAtomContext | null {
        if (i === undefined) {
            return this.getRuleContexts(TypeAtomContext);
        }

        return this.getRuleContext(i, TypeAtomContext);
    }
    public DOT(): antlr.TerminalNode[];
    public DOT(i: number): antlr.TerminalNode | null;
    public DOT(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.DOT);
    	} else {
    		return this.getToken(DeduKtParser.DOT, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_productType;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterProductType) {
             listener.enterProductType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitProductType) {
             listener.exitProductType(this);
        }
    }
}


export class TypeAtomContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_typeAtom;
    }
    public override copyFrom(ctx: TypeAtomContext): void {
        super.copyFrom(ctx);
    }
}
export class StructuralContextTypeContext extends TypeAtomContext {
    public constructor(ctx: TypeAtomContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterStructuralContextType) {
             listener.enterStructuralContextType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitStructuralContextType) {
             listener.exitStructuralContextType(this);
        }
    }
}
export class LiteralTypeIndexContext extends TypeAtomContext {
    public constructor(ctx: TypeAtomContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public literal(): LiteralContext {
        return this.getRuleContext(0, LiteralContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterLiteralTypeIndex) {
             listener.enterLiteralTypeIndex(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitLiteralTypeIndex) {
             listener.exitLiteralTypeIndex(this);
        }
    }
}
export class UnitTypeContext extends TypeAtomContext {
    public constructor(ctx: TypeAtomContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterUnitType) {
             listener.enterUnitType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitUnitType) {
             listener.exitUnitType(this);
        }
    }
}
export class NamedOrAppliedTypeContext extends TypeAtomContext {
    public constructor(ctx: TypeAtomContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public qualifiedName(): QualifiedNameContext {
        return this.getRuleContext(0, QualifiedNameContext)!;
    }
    public typeArgs(): TypeArgsContext | null {
        return this.getRuleContext(0, TypeArgsContext);
    }
    public callArgs(): CallArgsContext | null {
        return this.getRuleContext(0, CallArgsContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNamedOrAppliedType) {
             listener.enterNamedOrAppliedType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNamedOrAppliedType) {
             listener.exitNamedOrAppliedType(this);
        }
    }
}
export class GroupedTypeContext extends TypeAtomContext {
    public constructor(ctx: TypeAtomContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterGroupedType) {
             listener.enterGroupedType(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitGroupedType) {
             listener.exitGroupedType(this);
        }
    }
}


export class TypeArgsContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LANGLE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LANGLE, 0)!;
    }
    public typeArg(): TypeArgContext[];
    public typeArg(i: number): TypeArgContext | null;
    public typeArg(i?: number): TypeArgContext[] | TypeArgContext | null {
        if (i === undefined) {
            return this.getRuleContexts(TypeArgContext);
        }

        return this.getRuleContext(i, TypeArgContext);
    }
    public RANGLE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RANGLE, 0)!;
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_typeArgs;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterTypeArgs) {
             listener.enterTypeArgs(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitTypeArgs) {
             listener.exitTypeArgs(this);
        }
    }
}


export class TypeArgContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_typeArg;
    }
    public override copyFrom(ctx: TypeArgContext): void {
        super.copyFrom(ctx);
    }
}
export class DependentArrowTypeArgContext extends TypeArgContext {
    public constructor(ctx: TypeArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public namedParam(): NamedParamContext[];
    public namedParam(i: number): NamedParamContext | null;
    public namedParam(i?: number): NamedParamContext[] | NamedParamContext | null {
        if (i === undefined) {
            return this.getRuleContexts(NamedParamContext);
        }

        return this.getRuleContext(i, NamedParamContext);
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public ARROW(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.ARROW, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterDependentArrowTypeArg) {
             listener.enterDependentArrowTypeArg(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitDependentArrowTypeArg) {
             listener.exitDependentArrowTypeArg(this);
        }
    }
}
export class EffectTypeArgContext extends TypeArgContext {
    public constructor(ctx: TypeArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public functionType(): FunctionTypeContext {
        return this.getRuleContext(0, FunctionTypeContext)!;
    }
    public annotation(): AnnotationContext[];
    public annotation(i: number): AnnotationContext | null;
    public annotation(i?: number): AnnotationContext[] | AnnotationContext | null {
        if (i === undefined) {
            return this.getRuleContexts(AnnotationContext);
        }

        return this.getRuleContext(i, AnnotationContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterEffectTypeArg) {
             listener.enterEffectTypeArg(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitEffectTypeArg) {
             listener.exitEffectTypeArg(this);
        }
    }
}
export class UnresolvedOrArrowArgContext extends TypeArgContext {
    public constructor(ctx: TypeArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public typeArgExpr(): TypeArgExprContext {
        return this.getRuleContext(0, TypeArgExprContext)!;
    }
    public ARROW(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.ARROW, 0);
    }
    public typeExpr(): TypeExprContext | null {
        return this.getRuleContext(0, TypeExprContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterUnresolvedOrArrowArg) {
             listener.enterUnresolvedOrArrowArg(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitUnresolvedOrArrowArg) {
             listener.exitUnresolvedOrArrowArg(this);
        }
    }
}
export class VarianceTypeArgContext extends TypeArgContext {
    public constructor(ctx: TypeArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public varianceModifier(): VarianceModifierContext {
        return this.getRuleContext(0, VarianceModifierContext)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterVarianceTypeArg) {
             listener.enterVarianceTypeArg(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitVarianceTypeArg) {
             listener.exitVarianceTypeArg(this);
        }
    }
}
export class QuantifiedTypeArgContext extends TypeArgContext {
    public constructor(ctx: TypeArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public quantifiedProp(): QuantifiedPropContext {
        return this.getRuleContext(0, QuantifiedPropContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterQuantifiedTypeArg) {
             listener.enterQuantifiedTypeArg(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitQuantifiedTypeArg) {
             listener.exitQuantifiedTypeArg(this);
        }
    }
}
export class ProductTypeArgContext extends TypeArgContext {
    public constructor(ctx: TypeArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public productType(): ProductTypeContext {
        return this.getRuleContext(0, ProductTypeContext)!;
    }
    public DOT(): antlr.TerminalNode[];
    public DOT(i: number): antlr.TerminalNode | null;
    public DOT(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.DOT);
    	} else {
    		return this.getToken(DeduKtParser.DOT, i);
    	}
    }
    public typeAtom(): TypeAtomContext[];
    public typeAtom(i: number): TypeAtomContext | null;
    public typeAtom(i?: number): TypeAtomContext[] | TypeAtomContext | null {
        if (i === undefined) {
            return this.getRuleContexts(TypeAtomContext);
        }

        return this.getRuleContext(i, TypeAtomContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterProductTypeArg) {
             listener.enterProductTypeArg(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitProductTypeArg) {
             listener.exitProductTypeArg(this);
        }
    }
}


export class TypeArgExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public juxtaChain(): JuxtaChainContext[];
    public juxtaChain(i: number): JuxtaChainContext | null;
    public juxtaChain(i?: number): JuxtaChainContext[] | JuxtaChainContext | null {
        if (i === undefined) {
            return this.getRuleContexts(JuxtaChainContext);
        }

        return this.getRuleContext(i, JuxtaChainContext);
    }
    public SYMBOL(): antlr.TerminalNode[];
    public SYMBOL(i: number): antlr.TerminalNode | null;
    public SYMBOL(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.SYMBOL);
    	} else {
    		return this.getToken(DeduKtParser.SYMBOL, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_typeArgExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterTypeArgExpr) {
             listener.enterTypeArgExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitTypeArgExpr) {
             listener.exitTypeArgExpr(this);
        }
    }
}


export class ExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public inspectionExpr(): InspectionExprContext | null {
        return this.getRuleContext(0, InspectionExprContext);
    }
    public operatorChain(): OperatorChainContext | null {
        return this.getRuleContext(0, OperatorChainContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_expr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterExpr) {
             listener.enterExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitExpr) {
             listener.exitExpr(this);
        }
    }
}


export class InspectionExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public operatorToken(): OperatorTokenContext {
        return this.getRuleContext(0, OperatorTokenContext)!;
    }
    public QUESTION(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.QUESTION, 0);
    }
    public DOUBLE_QUESTION(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.DOUBLE_QUESTION, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_inspectionExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterInspectionExpr) {
             listener.enterInspectionExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitInspectionExpr) {
             listener.exitInspectionExpr(this);
        }
    }
}


export class OperatorChainContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public chainSegment(): ChainSegmentContext[];
    public chainSegment(i: number): ChainSegmentContext | null;
    public chainSegment(i?: number): ChainSegmentContext[] | ChainSegmentContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ChainSegmentContext);
        }

        return this.getRuleContext(i, ChainSegmentContext);
    }
    public BACKTICK(): antlr.TerminalNode[];
    public BACKTICK(i: number): antlr.TerminalNode | null;
    public BACKTICK(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.BACKTICK);
    	} else {
    		return this.getToken(DeduKtParser.BACKTICK, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_operatorChain;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterOperatorChain) {
             listener.enterOperatorChain(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitOperatorChain) {
             listener.exitOperatorChain(this);
        }
    }
}


export class ChainSegmentContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public juxtaChain(): JuxtaChainContext[];
    public juxtaChain(i: number): JuxtaChainContext | null;
    public juxtaChain(i?: number): JuxtaChainContext[] | JuxtaChainContext | null {
        if (i === undefined) {
            return this.getRuleContexts(JuxtaChainContext);
        }

        return this.getRuleContext(i, JuxtaChainContext);
    }
    public operatorToken(): OperatorTokenContext[];
    public operatorToken(i: number): OperatorTokenContext | null;
    public operatorToken(i?: number): OperatorTokenContext[] | OperatorTokenContext | null {
        if (i === undefined) {
            return this.getRuleContexts(OperatorTokenContext);
        }

        return this.getRuleContext(i, OperatorTokenContext);
    }
    public chainSeparator(): ChainSeparatorContext[];
    public chainSeparator(i: number): ChainSeparatorContext | null;
    public chainSeparator(i?: number): ChainSeparatorContext[] | ChainSeparatorContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ChainSeparatorContext);
        }

        return this.getRuleContext(i, ChainSeparatorContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_chainSegment;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterChainSegment) {
             listener.enterChainSegment(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitChainSegment) {
             listener.exitChainSegment(this);
        }
    }
}


export class ChainSeparatorContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public operatorToken(): OperatorTokenContext[];
    public operatorToken(i: number): OperatorTokenContext | null;
    public operatorToken(i?: number): OperatorTokenContext[] | OperatorTokenContext | null {
        if (i === undefined) {
            return this.getRuleContexts(OperatorTokenContext);
        }

        return this.getRuleContext(i, OperatorTokenContext);
    }
    public IS(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IS, 0);
    }
    public typeExpr(): TypeExprContext | null {
        return this.getRuleContext(0, TypeExprContext);
    }
    public IN(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IN, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_chainSeparator;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterChainSeparator) {
             listener.enterChainSeparator(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitChainSeparator) {
             listener.exitChainSeparator(this);
        }
    }
}


export class JuxtaChainContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public postfixExpr(): PostfixExprContext[];
    public postfixExpr(i: number): PostfixExprContext | null;
    public postfixExpr(i?: number): PostfixExprContext[] | PostfixExprContext | null {
        if (i === undefined) {
            return this.getRuleContexts(PostfixExprContext);
        }

        return this.getRuleContext(i, PostfixExprContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_juxtaChain;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterJuxtaChain) {
             listener.enterJuxtaChain(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitJuxtaChain) {
             listener.exitJuxtaChain(this);
        }
    }
}


export class OperatorTokenContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public SYMBOL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.SYMBOL, 0);
    }
    public attachment(): AttachmentContext[];
    public attachment(i: number): AttachmentContext | null;
    public attachment(i?: number): AttachmentContext[] | AttachmentContext | null {
        if (i === undefined) {
            return this.getRuleContexts(AttachmentContext);
        }

        return this.getRuleContext(i, AttachmentContext);
    }
    public EQ(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.EQ, 0);
    }
    public EQEQ(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.EQEQ, 0);
    }
    public NEQ(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.NEQ, 0);
    }
    public LE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LE, 0);
    }
    public GE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.GE, 0);
    }
    public LANGLE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LANGLE, 0);
    }
    public RANGLE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.RANGLE, 0);
    }
    public AND_AND(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.AND_AND, 0);
    }
    public OR_OR(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.OR_OR, 0);
    }
    public MACRO_SYM(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.MACRO_SYM, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_operatorToken;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterOperatorToken) {
             listener.enterOperatorToken(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitOperatorToken) {
             listener.exitOperatorToken(this);
        }
    }
}


export class PostfixExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public primaryExpr(): PrimaryExprContext {
        return this.getRuleContext(0, PrimaryExprContext)!;
    }
    public postfixSuffix(): PostfixSuffixContext[];
    public postfixSuffix(i: number): PostfixSuffixContext | null;
    public postfixSuffix(i?: number): PostfixSuffixContext[] | PostfixSuffixContext | null {
        if (i === undefined) {
            return this.getRuleContexts(PostfixSuffixContext);
        }

        return this.getRuleContext(i, PostfixSuffixContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_postfixExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterPostfixExpr) {
             listener.enterPostfixExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitPostfixExpr) {
             listener.exitPostfixExpr(this);
        }
    }
}


export class PostfixSuffixContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_postfixSuffix;
    }
    public override copyFrom(ctx: PostfixSuffixContext): void {
        super.copyFrom(ctx);
    }
}
export class TypeArgsSuffixContext extends PostfixSuffixContext {
    public constructor(ctx: PostfixSuffixContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public typeArgs(): TypeArgsContext {
        return this.getRuleContext(0, TypeArgsContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterTypeArgsSuffix) {
             listener.enterTypeArgsSuffix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitTypeArgsSuffix) {
             listener.exitTypeArgsSuffix(this);
        }
    }
}
export class CallArgsSuffixContext extends PostfixSuffixContext {
    public constructor(ctx: PostfixSuffixContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public callArgs(): CallArgsContext {
        return this.getRuleContext(0, CallArgsContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterCallArgsSuffix) {
             listener.enterCallArgsSuffix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitCallArgsSuffix) {
             listener.exitCallArgsSuffix(this);
        }
    }
}
export class ScriptAttachmentSuffixContext extends PostfixSuffixContext {
    public constructor(ctx: PostfixSuffixContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public attachment(): AttachmentContext {
        return this.getRuleContext(0, AttachmentContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterScriptAttachmentSuffix) {
             listener.enterScriptAttachmentSuffix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitScriptAttachmentSuffix) {
             listener.exitScriptAttachmentSuffix(this);
        }
    }
}
export class MemberAccessSuffixContext extends PostfixSuffixContext {
    public constructor(ctx: PostfixSuffixContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public DOT_NAME(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.DOT_NAME, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterMemberAccessSuffix) {
             listener.enterMemberAccessSuffix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitMemberAccessSuffix) {
             listener.exitMemberAccessSuffix(this);
        }
    }
}
export class IndexAccessSuffixContext extends PostfixSuffixContext {
    public constructor(ctx: PostfixSuffixContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public indexSuffix(): IndexSuffixContext {
        return this.getRuleContext(0, IndexSuffixContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterIndexAccessSuffix) {
             listener.enterIndexAccessSuffix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitIndexAccessSuffix) {
             listener.exitIndexAccessSuffix(this);
        }
    }
}


export class AttachmentContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_attachment;
    }
    public override copyFrom(ctx: AttachmentContext): void {
        super.copyFrom(ctx);
    }
}
export class SuperscriptAttachmentContext extends AttachmentContext {
    public constructor(ctx: AttachmentContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public SUPERSCRIPT_OPEN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SUPERSCRIPT_OPEN, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public argList(): ArgListContext | null {
        return this.getRuleContext(0, ArgListContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterSuperscriptAttachment) {
             listener.enterSuperscriptAttachment(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitSuperscriptAttachment) {
             listener.exitSuperscriptAttachment(this);
        }
    }
}
export class SubscriptAttachmentContext extends AttachmentContext {
    public constructor(ctx: AttachmentContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public SUBSCRIPT_OPEN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SUBSCRIPT_OPEN, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public argList(): ArgListContext | null {
        return this.getRuleContext(0, ArgListContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterSubscriptAttachment) {
             listener.enterSubscriptAttachment(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitSubscriptAttachment) {
             listener.exitSubscriptAttachment(this);
        }
    }
}


export class IndexSuffixContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LBRACK(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACK, 0)!;
    }
    public expr(): ExprContext[];
    public expr(i: number): ExprContext | null;
    public expr(i?: number): ExprContext[] | ExprContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ExprContext);
        }

        return this.getRuleContext(i, ExprContext);
    }
    public RBRACK(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACK, 0)!;
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_indexSuffix;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterIndexSuffix) {
             listener.enterIndexSuffix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitIndexSuffix) {
             listener.exitIndexSuffix(this);
        }
    }
}


export class CallArgsContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public argList(): ArgListContext | null {
        return this.getRuleContext(0, ArgListContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_callArgs;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterCallArgs) {
             listener.enterCallArgs(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitCallArgs) {
             listener.exitCallArgs(this);
        }
    }
}


export class ArgListContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public callArg(): CallArgContext[];
    public callArg(i: number): CallArgContext | null;
    public callArg(i?: number): CallArgContext[] | CallArgContext | null {
        if (i === undefined) {
            return this.getRuleContexts(CallArgContext);
        }

        return this.getRuleContext(i, CallArgContext);
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_argList;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterArgList) {
             listener.enterArgList(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitArgList) {
             listener.exitArgList(this);
        }
    }
}


export class CallArgContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_callArg;
    }
    public override copyFrom(ctx: CallArgContext): void {
        super.copyFrom(ctx);
    }
}
export class PositionalArgumentContext extends CallArgContext {
    public constructor(ctx: CallArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterPositionalArgument) {
             listener.enterPositionalArgument(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitPositionalArgument) {
             listener.exitPositionalArgument(this);
        }
    }
}
export class NamedArgumentContext extends CallArgContext {
    public constructor(ctx: CallArgContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public IDENT(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IDENT, 0)!;
    }
    public WALRUS(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.WALRUS, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNamedArgument) {
             listener.enterNamedArgument(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNamedArgument) {
             listener.exitNamedArgument(this);
        }
    }
}


export class PrimaryExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_primaryExpr;
    }
    public override copyFrom(ctx: PrimaryExprContext): void {
        super.copyFrom(ctx);
    }
}
export class QuotePrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public quoteExpr(): QuoteExprContext {
        return this.getRuleContext(0, QuoteExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterQuotePrimaryExpr) {
             listener.enterQuotePrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitQuotePrimaryExpr) {
             listener.exitQuotePrimaryExpr(this);
        }
    }
}
export class SplicePrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public spliceExpr(): SpliceExprContext {
        return this.getRuleContext(0, SpliceExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterSplicePrimaryExpr) {
             listener.enterSplicePrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitSplicePrimaryExpr) {
             listener.exitSplicePrimaryExpr(this);
        }
    }
}
export class AnonymousFuncPrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public anonymousFuncExpr(): AnonymousFuncExprContext {
        return this.getRuleContext(0, AnonymousFuncExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterAnonymousFuncPrimaryExpr) {
             listener.enterAnonymousFuncPrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitAnonymousFuncPrimaryExpr) {
             listener.exitAnonymousFuncPrimaryExpr(this);
        }
    }
}
export class IdentExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public IDENT(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IDENT, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterIdentExpr) {
             listener.enterIdentExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitIdentExpr) {
             listener.exitIdentExpr(this);
        }
    }
}
export class PipePlaceholderExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public UNDERSCORE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.UNDERSCORE, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterPipePlaceholderExpr) {
             listener.enterPipePlaceholderExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitPipePlaceholderExpr) {
             listener.exitPipePlaceholderExpr(this);
        }
    }
}
export class DoBlockPrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public doBlockExpr(): DoBlockExprContext {
        return this.getRuleContext(0, DoBlockExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterDoBlockPrimaryExpr) {
             listener.enterDoBlockPrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitDoBlockPrimaryExpr) {
             listener.exitDoBlockPrimaryExpr(this);
        }
    }
}
export class WhenPrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public whenExpr(): WhenExprContext {
        return this.getRuleContext(0, WhenExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterWhenPrimaryExpr) {
             listener.enterWhenPrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitWhenPrimaryExpr) {
             listener.exitWhenPrimaryExpr(this);
        }
    }
}
export class MacroSymExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public MACRO_SYM(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.MACRO_SYM, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterMacroSymExpr) {
             listener.enterMacroSymExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitMacroSymExpr) {
             listener.exitMacroSymExpr(this);
        }
    }
}
export class IfPrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public ifExpr(): IfExprContext {
        return this.getRuleContext(0, IfExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterIfPrimaryExpr) {
             listener.enterIfPrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitIfPrimaryExpr) {
             listener.exitIfPrimaryExpr(this);
        }
    }
}
export class BracePrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public braceExpr(): BraceExprContext {
        return this.getRuleContext(0, BraceExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterBracePrimaryExpr) {
             listener.enterBracePrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitBracePrimaryExpr) {
             listener.exitBracePrimaryExpr(this);
        }
    }
}
export class CircumfixPrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public circumfixExpr(): CircumfixExprContext {
        return this.getRuleContext(0, CircumfixExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterCircumfixPrimaryExpr) {
             listener.enterCircumfixPrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitCircumfixPrimaryExpr) {
             listener.exitCircumfixPrimaryExpr(this);
        }
    }
}
export class LiteralExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public literal(): LiteralContext {
        return this.getRuleContext(0, LiteralContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterLiteralExpr) {
             listener.enterLiteralExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitLiteralExpr) {
             listener.exitLiteralExpr(this);
        }
    }
}
export class ParenExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterParenExpr) {
             listener.enterParenExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitParenExpr) {
             listener.exitParenExpr(this);
        }
    }
}
export class TryPrimaryExprContext extends PrimaryExprContext {
    public constructor(ctx: PrimaryExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public tryExpr(): TryExprContext {
        return this.getRuleContext(0, TryExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterTryPrimaryExpr) {
             listener.enterTryPrimaryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitTryPrimaryExpr) {
             listener.exitTryPrimaryExpr(this);
        }
    }
}


export class AnonymousFuncExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public ARROW(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.ARROW, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public WALRUS(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.WALRUS, 0)!;
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public namedParam(): NamedParamContext[];
    public namedParam(i: number): NamedParamContext | null;
    public namedParam(i?: number): NamedParamContext[] | NamedParamContext | null {
        if (i === undefined) {
            return this.getRuleContexts(NamedParamContext);
        }

        return this.getRuleContext(i, NamedParamContext);
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_anonymousFuncExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterAnonymousFuncExpr) {
             listener.enterAnonymousFuncExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitAnonymousFuncExpr) {
             listener.exitAnonymousFuncExpr(this);
        }
    }
}


export class QuoteExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public QUOTE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.QUOTE, 0)!;
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_quoteExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterQuoteExpr) {
             listener.enterQuoteExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitQuoteExpr) {
             listener.exitQuoteExpr(this);
        }
    }
}


export class SpliceExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public SPLICE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SPLICE, 0)!;
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_spliceExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterSpliceExpr) {
             listener.enterSpliceExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitSpliceExpr) {
             listener.exitSpliceExpr(this);
        }
    }
}


export class DoBlockExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public DO(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.DO, 0)!;
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_doBlockExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterDoBlockExpr) {
             listener.enterDoBlockExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitDoBlockExpr) {
             listener.exitDoBlockExpr(this);
        }
    }
}


export class CircumfixExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_circumfixExpr;
    }
    public override copyFrom(ctx: CircumfixExprContext): void {
        super.copyFrom(ctx);
    }
}
export class BarCircumfixContext extends CircumfixExprContext {
    public constructor(ctx: CircumfixExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public PIPE(): antlr.TerminalNode[];
    public PIPE(i: number): antlr.TerminalNode | null;
    public PIPE(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.PIPE);
    	} else {
    		return this.getToken(DeduKtParser.PIPE, i);
    	}
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterBarCircumfix) {
             listener.enterBarCircumfix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitBarCircumfix) {
             listener.exitBarCircumfix(this);
        }
    }
}
export class NormCircumfixContext extends CircumfixExprContext {
    public constructor(ctx: CircumfixExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public NORM_DELIM(): antlr.TerminalNode[];
    public NORM_DELIM(i: number): antlr.TerminalNode | null;
    public NORM_DELIM(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.NORM_DELIM);
    	} else {
    		return this.getToken(DeduKtParser.NORM_DELIM, i);
    	}
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNormCircumfix) {
             listener.enterNormCircumfix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNormCircumfix) {
             listener.exitNormCircumfix(this);
        }
    }
}
export class AngleCircumfixContext extends CircumfixExprContext {
    public constructor(ctx: CircumfixExprContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LANGLE_BRACK(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LANGLE_BRACK, 0)!;
    }
    public expr(): ExprContext[];
    public expr(i: number): ExprContext | null;
    public expr(i?: number): ExprContext[] | ExprContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ExprContext);
        }

        return this.getRuleContext(i, ExprContext);
    }
    public RANGLE_BRACK(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RANGLE_BRACK, 0)!;
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterAngleCircumfix) {
             listener.enterAngleCircumfix(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitAngleCircumfix) {
             listener.exitAngleCircumfix(this);
        }
    }
}


export class BraceExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public block(): BlockContext | null {
        return this.getRuleContext(0, BlockContext);
    }
    public listLiteral(): ListLiteralContext | null {
        return this.getRuleContext(0, ListLiteralContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_braceExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterBraceExpr) {
             listener.enterBraceExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitBraceExpr) {
             listener.exitBraceExpr(this);
        }
    }
}


export class BlockContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public statement(): StatementContext[];
    public statement(i: number): StatementContext | null;
    public statement(i?: number): StatementContext[] | StatementContext | null {
        if (i === undefined) {
            return this.getRuleContexts(StatementContext);
        }

        return this.getRuleContext(i, StatementContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_block;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterBlock) {
             listener.enterBlock(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitBlock) {
             listener.exitBlock(this);
        }
    }
}


export class ListLiteralContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_listLiteral;
    }
    public override copyFrom(ctx: ListLiteralContext): void {
        super.copyFrom(ctx);
    }
}
export class NonEmptyListLiteralContext extends ListLiteralContext {
    public constructor(ctx: ListLiteralContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public expr(): ExprContext[];
    public expr(i: number): ExprContext | null;
    public expr(i?: number): ExprContext[] | ExprContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ExprContext);
        }

        return this.getRuleContext(i, ExprContext);
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterNonEmptyListLiteral) {
             listener.enterNonEmptyListLiteral(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitNonEmptyListLiteral) {
             listener.exitNonEmptyListLiteral(this);
        }
    }
}
export class EmptyListLiteralContext extends ListLiteralContext {
    public constructor(ctx: ListLiteralContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public COMMA(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.COMMA, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterEmptyListLiteral) {
             listener.enterEmptyListLiteral(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitEmptyListLiteral) {
             listener.exitEmptyListLiteral(this);
        }
    }
}


export class IfExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public IF(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IF, 0)!;
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public block(): BlockContext[];
    public block(i: number): BlockContext | null;
    public block(i?: number): BlockContext[] | BlockContext | null {
        if (i === undefined) {
            return this.getRuleContexts(BlockContext);
        }

        return this.getRuleContext(i, BlockContext);
    }
    public ELSE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.ELSE, 0);
    }
    public ifExpr(): IfExprContext | null {
        return this.getRuleContext(0, IfExprContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_ifExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterIfExpr) {
             listener.enterIfExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitIfExpr) {
             listener.exitIfExpr(this);
        }
    }
}


export class WhenExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public WHEN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.WHEN, 0)!;
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public LPAREN(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.LPAREN, 0);
    }
    public expr(): ExprContext | null {
        return this.getRuleContext(0, ExprContext);
    }
    public RPAREN(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.RPAREN, 0);
    }
    public whenBranch(): WhenBranchContext[];
    public whenBranch(i: number): WhenBranchContext | null;
    public whenBranch(i?: number): WhenBranchContext[] | WhenBranchContext | null {
        if (i === undefined) {
            return this.getRuleContexts(WhenBranchContext);
        }

        return this.getRuleContext(i, WhenBranchContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_whenExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterWhenExpr) {
             listener.enterWhenExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitWhenExpr) {
             listener.exitWhenExpr(this);
        }
    }
}


export class WhenBranchContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public pattern(): PatternContext[];
    public pattern(i: number): PatternContext | null;
    public pattern(i?: number): PatternContext[] | PatternContext | null {
        if (i === undefined) {
            return this.getRuleContexts(PatternContext);
        }

        return this.getRuleContext(i, PatternContext);
    }
    public ARROW(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.ARROW, 0)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public block(): BlockContext | null {
        return this.getRuleContext(0, BlockContext);
    }
    public expr(): ExprContext[];
    public expr(i: number): ExprContext | null;
    public expr(i?: number): ExprContext[] | ExprContext | null {
        if (i === undefined) {
            return this.getRuleContexts(ExprContext);
        }

        return this.getRuleContext(i, ExprContext);
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public IF(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IF, 0);
    }
    public ELSE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.ELSE, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_whenBranch;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterWhenBranch) {
             listener.enterWhenBranch(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitWhenBranch) {
             listener.exitWhenBranch(this);
        }
    }
}


export class PatternContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_pattern;
    }
    public override copyFrom(ctx: PatternContext): void {
        super.copyFrom(ctx);
    }
}
export class LiteralPatternContext extends PatternContext {
    public constructor(ctx: PatternContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public literal(): LiteralContext {
        return this.getRuleContext(0, LiteralContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterLiteralPattern) {
             listener.enterLiteralPattern(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitLiteralPattern) {
             listener.exitLiteralPattern(this);
        }
    }
}
export class ExprPatternContext extends PatternContext {
    public constructor(ctx: PatternContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterExprPattern) {
             listener.enterExprPattern(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitExprPattern) {
             listener.exitExprPattern(this);
        }
    }
}
export class RangeTestPatternContext extends PatternContext {
    public constructor(ctx: PatternContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public IN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IN, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterRangeTestPattern) {
             listener.enterRangeTestPattern(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitRangeTestPattern) {
             listener.exitRangeTestPattern(this);
        }
    }
}
export class BinderOrConstPatternContext extends PatternContext {
    public constructor(ctx: PatternContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public IDENT(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IDENT, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterBinderOrConstPattern) {
             listener.enterBinderOrConstPattern(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitBinderOrConstPattern) {
             listener.exitBinderOrConstPattern(this);
        }
    }
}
export class TypeTestPatternContext extends PatternContext {
    public constructor(ctx: PatternContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public IS(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IS, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterTypeTestPattern) {
             listener.enterTypeTestPattern(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitTypeTestPattern) {
             listener.exitTypeTestPattern(this);
        }
    }
}
export class DestructurePatternContext extends PatternContext {
    public constructor(ctx: PatternContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public qualifiedName(): QualifiedNameContext {
        return this.getRuleContext(0, QualifiedNameContext)!;
    }
    public LBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LBRACE, 0)!;
    }
    public RBRACE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RBRACE, 0)!;
    }
    public patternList(): PatternListContext | null {
        return this.getRuleContext(0, PatternListContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterDestructurePattern) {
             listener.enterDestructurePattern(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitDestructurePattern) {
             listener.exitDestructurePattern(this);
        }
    }
}
export class WildcardPatternContext extends PatternContext {
    public constructor(ctx: PatternContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public UNDERSCORE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.UNDERSCORE, 0)!;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterWildcardPattern) {
             listener.enterWildcardPattern(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitWildcardPattern) {
             listener.exitWildcardPattern(this);
        }
    }
}


export class PatternListContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public pattern(): PatternContext[];
    public pattern(i: number): PatternContext | null;
    public pattern(i?: number): PatternContext[] | PatternContext | null {
        if (i === undefined) {
            return this.getRuleContexts(PatternContext);
        }

        return this.getRuleContext(i, PatternContext);
    }
    public COMMA(): antlr.TerminalNode[];
    public COMMA(i: number): antlr.TerminalNode | null;
    public COMMA(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COMMA);
    	} else {
    		return this.getToken(DeduKtParser.COMMA, i);
    	}
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_patternList;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterPatternList) {
             listener.enterPatternList(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitPatternList) {
             listener.exitPatternList(this);
        }
    }
}


export class LoopStatementContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_loopStatement;
    }
    public override copyFrom(ctx: LoopStatementContext): void {
        super.copyFrom(ctx);
    }
}
export class ForLoopContext extends LoopStatementContext {
    public constructor(ctx: LoopStatementContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public FOR(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.FOR, 0)!;
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public binderName(): BinderNameContext {
        return this.getRuleContext(0, BinderNameContext)!;
    }
    public IN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.IN, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public IDENT(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IDENT, 0);
    }
    public COLON(): antlr.TerminalNode[];
    public COLON(i: number): antlr.TerminalNode | null;
    public COLON(i?: number): antlr.TerminalNode | null | antlr.TerminalNode[] {
    	if (i === undefined) {
    		return this.getTokens(DeduKtParser.COLON);
    	} else {
    		return this.getToken(DeduKtParser.COLON, i);
    	}
    }
    public typeExpr(): TypeExprContext | null {
        return this.getRuleContext(0, TypeExprContext);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterForLoop) {
             listener.enterForLoop(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitForLoop) {
             listener.exitForLoop(this);
        }
    }
}
export class WhileLoopContext extends LoopStatementContext {
    public constructor(ctx: LoopStatementContext) {
        super(ctx.parent, ctx.invokingState);
        super.copyFrom(ctx);
    }
    public WHILE(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.WHILE, 0)!;
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public expr(): ExprContext {
        return this.getRuleContext(0, ExprContext)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public SEMI(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.SEMI, 0)!;
    }
    public IDENT(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.IDENT, 0);
    }
    public COLON(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.COLON, 0);
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterWhileLoop) {
             listener.enterWhileLoop(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitWhileLoop) {
             listener.exitWhileLoop(this);
        }
    }
}


export class TryExprContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public TRY(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.TRY, 0)!;
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public catchClause(): CatchClauseContext[];
    public catchClause(i: number): CatchClauseContext | null;
    public catchClause(i?: number): CatchClauseContext[] | CatchClauseContext | null {
        if (i === undefined) {
            return this.getRuleContexts(CatchClauseContext);
        }

        return this.getRuleContext(i, CatchClauseContext);
    }
    public finallyClause(): FinallyClauseContext | null {
        return this.getRuleContext(0, FinallyClauseContext);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_tryExpr;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterTryExpr) {
             listener.enterTryExpr(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitTryExpr) {
             listener.exitTryExpr(this);
        }
    }
}


export class CatchClauseContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public CATCH(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.CATCH, 0)!;
    }
    public LPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.LPAREN, 0)!;
    }
    public binderName(): BinderNameContext {
        return this.getRuleContext(0, BinderNameContext)!;
    }
    public COLON(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.COLON, 0)!;
    }
    public typeExpr(): TypeExprContext {
        return this.getRuleContext(0, TypeExprContext)!;
    }
    public RPAREN(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.RPAREN, 0)!;
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_catchClause;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterCatchClause) {
             listener.enterCatchClause(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitCatchClause) {
             listener.exitCatchClause(this);
        }
    }
}


export class FinallyClauseContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public FINALLY(): antlr.TerminalNode {
        return this.getToken(DeduKtParser.FINALLY, 0)!;
    }
    public block(): BlockContext {
        return this.getRuleContext(0, BlockContext)!;
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_finallyClause;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterFinallyClause) {
             listener.enterFinallyClause(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitFinallyClause) {
             listener.exitFinallyClause(this);
        }
    }
}


export class LiteralContext extends antlr.ParserRuleContext {
    public constructor(parent: antlr.ParserRuleContext | null, invokingState: number) {
        super(parent, invokingState);
    }
    public INT_LITERAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.INT_LITERAL, 0);
    }
    public HEX_LITERAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.HEX_LITERAL, 0);
    }
    public OCT_LITERAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.OCT_LITERAL, 0);
    }
    public BIN_LITERAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.BIN_LITERAL, 0);
    }
    public FLOAT_LITERAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.FLOAT_LITERAL, 0);
    }
    public CHAR_LITERAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.CHAR_LITERAL, 0);
    }
    public STRING_LITERAL(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.STRING_LITERAL, 0);
    }
    public MULTILINE_STRING(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.MULTILINE_STRING, 0);
    }
    public TRUE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.TRUE, 0);
    }
    public FALSE(): antlr.TerminalNode | null {
        return this.getToken(DeduKtParser.FALSE, 0);
    }
    public override get ruleIndex(): number {
        return DeduKtParser.RULE_literal;
    }
    public override enterRule(listener: DeduKtParserListener): void {
        if(listener.enterLiteral) {
             listener.enterLiteral(this);
        }
    }
    public override exitRule(listener: DeduKtParserListener): void {
        if(listener.exitLiteral) {
             listener.exitLiteral(this);
        }
    }
}
