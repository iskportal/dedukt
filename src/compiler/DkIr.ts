import type { SourceSpan } from '../ast/index.ts';

// ============================================================================
// DeduKt Typed Mid-Level IR (DK-IR) — Proof-Erased, Effect- & Kernel-Annotated
// ============================================================================

export type DkIrType =
  | { readonly kind: 'I64' }
  | { readonly kind: 'F64' }
  | { readonly kind: 'Bool' }
  | { readonly kind: 'Str' }
  | { readonly kind: 'Unit' }
  | { readonly kind: 'List'; readonly elem: DkIrType }
  | { readonly kind: 'Struct'; readonly name: string; readonly cName: string }
  | { readonly kind: 'Func'; readonly params: readonly DkIrType[]; readonly ret: DkIrType };

export const IR_I64: DkIrType = { kind: 'I64' };
export const IR_F64: DkIrType = { kind: 'F64' };
export const IR_BOOL: DkIrType = { kind: 'Bool' };
export const IR_STR: DkIrType = { kind: 'Str' };
export const IR_UNIT: DkIrType = { kind: 'Unit' };

export interface DkIrParam {
  readonly name: string;
  readonly type: DkIrType;
}

export interface DkIrStructField {
  readonly name: string;
  readonly type: DkIrType;
  readonly defaultInit: DkIrExpr | null;
}

export interface DkIrStruct {
  readonly name: string;
  readonly cName: string;
  readonly fields: readonly DkIrStructField[];
}

export interface DkIrCapture {
  readonly name: string;
  readonly type: DkIrType;
}

export type DkIrExpr =
  | { readonly kind: 'IntLit'; readonly value: bigint; readonly type: DkIrType }
  | { readonly kind: 'FloatLit'; readonly value: number; readonly type: DkIrType }
  | { readonly kind: 'BoolLit'; readonly value: boolean; readonly type: DkIrType }
  | { readonly kind: 'StrLit'; readonly value: string; readonly type: DkIrType }
  | { readonly kind: 'UnitLit'; readonly type: DkIrType }
  | { readonly kind: 'Var'; readonly name: string; readonly type: DkIrType }
  | {
      readonly kind: 'Unary';
      readonly op: '-' | '!';
      readonly operand: DkIrExpr;
      readonly type: DkIrType;
    }
  | {
      readonly kind: 'Binary';
      readonly op: '+' | '-' | '*' | '/' | '%' | '==' | '!=' | '<' | '<=' | '>' | '>=' | '&&' | '||';
      readonly left: DkIrExpr;
      readonly right: DkIrExpr;
      readonly type: DkIrType;
    }
  | {
      readonly kind: 'Call';
      readonly callee: string;
      readonly isBuiltin: boolean;
      readonly args: readonly DkIrExpr[];
      readonly type: DkIrType;
      readonly span: SourceSpan;
    }
  | {
      readonly kind: 'IndirectCall';
      readonly callee: DkIrExpr;
      readonly args: readonly DkIrExpr[];
      readonly type: DkIrType;
      readonly span: SourceSpan;
    }
  | {
      readonly kind: 'IfExpr';
      readonly cond: DkIrExpr;
      readonly thenExpr: DkIrExpr;
      readonly elseExpr: DkIrExpr;
      readonly type: DkIrType;
    }
  | {
      readonly kind: 'StructInit';
      readonly structCName: string;
      readonly fields: readonly { readonly name: string; readonly value: DkIrExpr }[];
      readonly type: DkIrType;
    }
  | {
      readonly kind: 'FieldGet';
      readonly receiver: DkIrExpr;
      readonly field: string;
      readonly type: DkIrType;
    }
  | {
      readonly kind: 'Closure';
      readonly fnCName: string;
      readonly envStructName: string | null;
      readonly captures: readonly { readonly name: string; readonly value: DkIrExpr; readonly type: DkIrType }[];
      readonly type: DkIrType;
    };

export type DkIrStmt =
  | {
      readonly kind: 'Let';
      readonly name: string;
      readonly isMut: boolean;
      readonly type: DkIrType;
      readonly init: DkIrExpr;
    }
  | {
      readonly kind: 'Assign';
      readonly name: string;
      readonly value: DkIrExpr;
    }
  | {
      readonly kind: 'ExprStmt';
      readonly expr: DkIrExpr;
    }
  | {
      readonly kind: 'Return';
      readonly value: DkIrExpr | null;
    }
  | {
      readonly kind: 'If';
      readonly cond: DkIrExpr;
      readonly thenBody: readonly DkIrStmt[];
      readonly elseBody: readonly DkIrStmt[];
    }
  | {
      readonly kind: 'While';
      readonly cond: DkIrExpr;
      readonly body: readonly DkIrStmt[];
    };

export interface DkIrFunction {
  readonly name: string;
  readonly cName: string;
  readonly params: readonly DkIrParam[];
  readonly returnType: DkIrType;
  readonly body: readonly DkIrStmt[];
  readonly isExport: boolean;
  readonly exportSymbol: string | null;
  readonly isKernel: boolean;
  readonly isPure: boolean;
  /** Non-null for closure-lifted functions taking `void* __dk_env` as parameter 0. */
  readonly closureEnvStruct: string | null;
  readonly closureCaptures: readonly DkIrCapture[];
  readonly span: SourceSpan;
}

export interface DkIrGlobal {
  readonly name: string;
  readonly cName: string;
  readonly type: DkIrType;
  readonly init: DkIrExpr;
}

export interface DkIrProgram {
  readonly entryModule: string;
  readonly structs: readonly DkIrStruct[];
  readonly globals: readonly DkIrGlobal[];
  readonly functions: readonly DkIrFunction[];
  readonly mainBody: readonly DkIrStmt[];
}
