import type {
  Annotation,
  BlockExpr,
  CallExpr,
  ContextDecl,
  DefDecl,
  Expr,
  IfExpr,
  LambdaExpr,
  Stmt,
} from '../ast/index.ts';
import type { ProjectLoadResult } from '../loader/index.ts';
import { symbolKey, type Type, type TypedModule } from '../semantics/index.ts';
import { M20_BUILTIN_SIGNATURES } from '../semantics/sysIoTyping.ts';
import {
  IR_BOOL,
  IR_F64,
  IR_I64,
  IR_STR,
  IR_UNIT,
  type DkIrCapture,
  type DkIrExpr,
  type DkIrFunction,
  type DkIrGlobal,
  type DkIrParam,
  type DkIrProgram,
  type DkIrStmt,
  type DkIrStruct,
  type DkIrStructField,
  type DkIrType,
} from './DkIr.ts';

const BINARY_OPS = new Set([
  '+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', '&&', '||',
]);
const UNARY_OPS = new Set(['unary-', '!']);

function isPropType(ty: Type | undefined): boolean {
  return ty !== undefined && ty.kind === 'App' && ty.name === 'Prop';
}

function sanitizeCIdent(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9_]/g, '_');
  const reserved = new Set([
    'auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do', 'double',
    'else', 'enum', 'extern', 'float', 'for', 'goto', 'if', 'inline', 'int', 'long',
    'register', 'restrict', 'return', 'short', 'signed', 'sizeof', 'static', 'struct',
    'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile', 'while', 'main',
  ]);
  return reserved.has(cleaned) ? `dk_${cleaned}` : cleaned;
}

function getExportSymbol(anns: readonly Annotation[], fallback: string): { isExport: boolean; symbol: string | null } {
  const exp = anns.find((a) => a.name === 'export');
  if (!exp) return { isExport: false, symbol: null };
  for (const arg of exp.args) {
    if (arg.kind === 'NamedArg' && arg.name === 'symbol' && arg.value.kind === 'StringLit') {
      return { isExport: true, symbol: arg.value.value };
    }
    if (arg.kind === 'PositionalArg' && arg.value.kind === 'StringLit') {
      return { isExport: true, symbol: arg.value.value };
    }
  }
  return { isExport: true, symbol: fallback };
}

/**
 * Lowers a multi-module `ProjectLoadResult` into a single proof-erased `DkIrProgram`
 * supporting Contexts/structs, Lists, mutable variables, `while` loops, and first-class closures.
 */
export function lowerProjectToIr(project: ProjectLoadResult): DkIrProgram {
  const structs: DkIrStruct[] = [];
  const globals: DkIrGlobal[] = [];
  const functions: DkIrFunction[] = [];
  const mainBody: DkIrStmt[] = [];

  const fnNameBySymKey = new Map<string, string>();
  const globalNameBySymKey = new Map<string, string>();
  const structBySymKey = new Map<string, DkIrStruct>();
  const structByName = new Map<string, DkIrStruct>();
  const usedCNames = new Set<string>();
  let closureCounter = 0;

  const allocCName = (modPrefix: string, name: string, exportSym: string | null): string => {
    if (exportSym) {
      usedCNames.add(exportSym);
      return exportSym;
    }
    const base = sanitizeCIdent(`${modPrefix}_${name}`);
    let cand = base;
    let i = 1;
    while (usedCNames.has(cand)) {
      cand = `${base}_${i++}`;
    }
    usedCNames.add(cand);
    return cand;
  };

  const lowerType = (ty: Type | undefined): DkIrType => {
    if (!ty) return IR_I64;
    if (ty.kind === 'Prim') {
      switch (ty.name) {
        case 'Int':
        case 'Int32':
        case 'Int64':
        case 'UInt32':
        case 'UInt64':
        case 'Nat':
          return IR_I64;
        case 'Float32':
        case 'Float64':
        case 'Real':
          return IR_F64;
        case 'Bool':
          return IR_BOOL;
        case 'String':
          return IR_STR;
        case 'Unit':
          return IR_UNIT;
      }
    }
    if (ty.kind === 'List') {
      return { kind: 'List', elem: lowerType(ty.element) };
    }
    if (ty.kind === 'Context') {
      const sk = symbolKey(ty.sym);
      const st = structBySymKey.get(sk) ?? structByName.get(ty.name);
      if (st) return { kind: 'Struct', name: st.name, cName: st.cName };
    }
    if (ty.kind === 'App') {
      const sk = symbolKey(ty.sym);
      const st = structBySymKey.get(sk) ?? structByName.get(ty.name);
      if (st) return { kind: 'Struct', name: st.name, cName: st.cName };
    }
    if (ty.kind === 'Func') {
      const params = ty.params
        .map((p) => lowerType(p.type))
        .filter((pt) => pt.kind !== 'Unit');
      return { kind: 'Func', params, ret: lowerType(ty.ret) };
    }
    return IR_I64;
  };

  // Pass 1: register all ContextDecls (structs) and top-level DefDecls across modules
  for (const loaded of project.modules) {
    const modPrefix = (loaded.packageName ?? 'main').replace(/\./g, '_');
    const visitTopDecls = (decls: readonly (ContextDecl | DefDecl)[]) => {
      for (const d of decls) {
        const sym = loaded.resolved.declSymbols.get(d);
        if (!sym) continue;
        const key = symbolKey(sym);
        if (d.kind === 'ContextDecl') {
          const cName = allocCName(`dk_ctx_${modPrefix}`, d.name, null);
          const placeholder: DkIrStruct = { name: d.name, cName, fields: [] };
          structBySymKey.set(key, placeholder);
          structByName.set(d.name, placeholder);
        } else if (d.kind === 'DefDecl') {
          const ty = loaded.typed.symbolTypes.get(key);
          if (isPropType(ty)) continue;
          if (d.typeAnn?.kind === 'FunctionType' || (ty && ty.kind === 'Func')) {
            const exp = getExportSymbol(d.annotations, d.name);
            const cName = allocCName(modPrefix, d.name, exp.isExport ? exp.symbol : null);
            fnNameBySymKey.set(key, cName);
          } else {
            const cName = allocCName(modPrefix, d.name, null);
            globalNameBySymKey.set(key, cName);
          }
        }
      }
    };
    const topDecls: (ContextDecl | DefDecl)[] = [];
    for (const d of loaded.ast.decls) {
      if (d.kind === 'ContextDecl' || d.kind === 'DefDecl') topDecls.push(d);
    }
    for (const st of loaded.ast.script) {
      if (st.kind === 'DeclStmt' && (st.decl.kind === 'ContextDecl' || st.decl.kind === 'DefDecl')) {
        topDecls.push(st.decl);
      }
    }
    visitTopDecls(topDecls);
  }

  // Helper to collect free variables referenced inside a LambdaExpr
  const collectFreeVars = (
    lambda: LambdaExpr,
    typed: TypedModule,
    lexicalScope: ReadonlyMap<string, DkIrType>,
  ): DkIrCapture[] => {
    const bound = new Set<string>();
    for (const p of lambda.params) {
      if (p.name) bound.add(sanitizeCIdent(p.name));
    }
    const found = new Map<string, DkIrType>();
    const walkExpr = (e: Expr): void => {
      switch (e.kind) {
        case 'Ident': {
          const cname = sanitizeCIdent(e.name);
          if (!bound.has(cname) && lexicalScope.has(cname) && !found.has(cname)) {
            found.set(cname, lexicalScope.get(cname)!);
          }
          return;
        }
        case 'CallExpr':
          walkExpr(e.callee);
          for (const a of e.args) walkExpr(a.value);
          return;
        case 'IfExpr':
          walkExpr(e.cond);
          walkExpr(e.thenBranch);
          walkExpr(e.elseBranch);
          return;
        case 'BlockExpr':
          for (const st of e.stmts) walkStmt(st);
          walkExpr(e.result);
          return;
        case 'MemberAccess':
          walkExpr(e.receiver);
          return;
        case 'LambdaExpr': {
          const innerBound = new Set(bound);
          for (const p of e.params) if (p.name) innerBound.add(sanitizeCIdent(p.name));
          const saved = new Set(bound);
          for (const b of innerBound) bound.add(b);
          walkExpr(e.body);
          bound.clear();
          for (const b of saved) bound.add(b);
          return;
        }
        case 'ReturnExpr':
          if (e.value) walkExpr(e.value);
          return;
        default:
          return;
      }
    };
    const walkStmt = (s: Stmt): void => {
      switch (s.kind) {
        case 'ValBind':
        case 'MutBind':
          walkExpr(s.init);
          bound.add(sanitizeCIdent(s.name));
          return;
        case 'AssignStmt':
          walkExpr(s.target);
          walkExpr(s.value);
          return;
        case 'WhileStmt':
          walkExpr(s.cond);
          walkExpr(s.body);
          return;
        case 'ReturnExpr':
          if (s.value) walkExpr(s.value);
          return;
        case 'ExprStmt':
          walkExpr(s.expr);
          return;
        default:
          return;
      }
    };
    walkExpr(lambda.body);
    return [...found.entries()].map(([name, type]) => ({ name, type }));
  };

  const lowerExpr = (
    expr: Expr,
    typed: TypedModule,
    lexicalScope: ReadonlyMap<string, DkIrType>,
  ): DkIrExpr => {
    const ty = lowerType(typed.exprTypes.get(expr));
    switch (expr.kind) {
      case 'IntLit':
        return { kind: 'IntLit', value: expr.value, type: IR_I64 };
      case 'FloatLit':
        return { kind: 'FloatLit', value: expr.value, type: IR_F64 };
      case 'BoolLit':
        return { kind: 'BoolLit', value: expr.value, type: IR_BOOL };
      case 'StringLit':
        return { kind: 'StrLit', value: expr.value, type: IR_STR };
      case 'UnitLit':
        return { kind: 'UnitLit', type: IR_UNIT };
      case 'Ident': {
        const refs = typed.resolved.identRefs.get(expr);
        if (refs && refs.length > 0) {
          const k = symbolKey(refs[0].sym);
          const gName = globalNameBySymKey.get(k);
          if (gName) return { kind: 'Var', name: gName, type: ty };
          const fName = fnNameBySymKey.get(k);
          if (fName) {
            return {
              kind: 'Closure',
              fnCName: `dk_thunk_${fName}`,
              envStructName: null,
              captures: [],
              type: ty,
            };
          }
        }
        return { kind: 'Var', name: sanitizeCIdent(expr.name), type: ty };
      }
      case 'MemberAccess': {
        const recv = lowerExpr(expr.receiver, typed, lexicalScope);
        return {
          kind: 'FieldGet',
          receiver: recv,
          field: sanitizeCIdent(expr.member),
          type: ty,
        };
      }
      case 'IfExpr': {
        const cond = lowerExpr(expr.cond, typed, lexicalScope);
        const thenExpr = lowerBranchAsExpr(expr.thenBranch, typed, lexicalScope);
        const elseExpr =
          expr.elseBranch.kind === 'UnitLit'
            ? { kind: 'UnitLit' as const, type: IR_UNIT }
            : expr.elseBranch.kind === 'IfExpr'
              ? lowerExpr(expr.elseBranch, typed, lexicalScope)
              : lowerBranchAsExpr(expr.elseBranch, typed, lexicalScope);
        return { kind: 'IfExpr', cond, thenExpr, elseExpr, type: ty };
      }
      case 'BlockExpr':
        return lowerBranchAsExpr(expr, typed, lexicalScope);
      case 'LambdaExpr':
        return lowerLambda(expr, typed, lexicalScope, ty);
      case 'CallExpr':
        return lowerCall(expr, typed, lexicalScope, ty);
      default:
        return { kind: 'UnitLit', type: IR_UNIT };
    }
  };

  const lowerLambda = (
    lambda: LambdaExpr,
    typed: TypedModule,
    lexicalScope: ReadonlyMap<string, DkIrType>,
    fnIrTy: DkIrType,
  ): DkIrExpr => {
    const id = ++closureCounter;
    const fnCName = `dk_closure_fn_${id}`;
    const captures = collectFreeVars(lambda, typed, lexicalScope);
    const envStructName = captures.length > 0 ? `dk_closure_env_${id}` : null;

    const params: DkIrParam[] = [];
    const innerScope = new Map<string, DkIrType>(lexicalScope);
    const rawFnTy = typed.exprTypes.get(lambda);
    for (let i = 0; i < lambda.params.length; i++) {
      const p = lambda.params[i];
      if (p.type.kind === 'UnitType') continue;
      const pName = sanitizeCIdent(p.name ?? `p${i}`);
      const pTy =
        rawFnTy && rawFnTy.kind === 'Func'
          ? lowerType(rawFnTy.params[i]?.type)
          : IR_I64;
      params.push({ name: pName, type: pTy });
      innerScope.set(pName, pTy);
    }

    const retTy = fnIrTy.kind === 'Func' ? fnIrTy.ret : IR_I64;
    const body = lowerBlock(lambda.body, typed, true, retTy, innerScope);

    functions.push({
      name: fnCName,
      cName: fnCName,
      params,
      returnType: retTy,
      body,
      isExport: false,
      exportSymbol: null,
      isKernel: false,
      isPure: false,
      closureEnvStruct: envStructName,
      closureCaptures: captures,
      span: lambda.span,
    });

    return {
      kind: 'Closure',
      fnCName,
      envStructName,
      captures: captures.map((c) => ({
        name: c.name,
        value: { kind: 'Var', name: c.name, type: c.type },
        type: c.type,
      })),
      type: fnIrTy,
    };
  };

  const lowerBranchAsExpr = (
    block: BlockExpr,
    typed: TypedModule,
    lexicalScope: ReadonlyMap<string, DkIrType>,
  ): DkIrExpr => {
    if (block.result.kind !== 'UnitLit') {
      return lowerExpr(block.result, typed, lexicalScope);
    }
    if (block.stmts.length === 1 && block.stmts[0].kind === 'ExprStmt') {
      return lowerExpr(block.stmts[0].expr, typed, lexicalScope);
    }
    if (block.stmts.length === 1 && block.stmts[0].kind === 'ReturnExpr' && block.stmts[0].value) {
      return lowerExpr(block.stmts[0].value, typed, lexicalScope);
    }
    return { kind: 'UnitLit', type: IR_UNIT };
  };

  const lowerCall = (
    call: CallExpr,
    typed: TypedModule,
    lexicalScope: ReadonlyMap<string, DkIrType>,
    retTy: DkIrType,
  ): DkIrExpr => {
    // Check if this is a Context constructor call (`Point{3, 4}` or `Point{x := 3, y := 4}`)
    if (call.callee.kind === 'Ident') {
      const refs = typed.resolved.identRefs.get(call.callee);
      const refSymKey = refs && refs.length > 0 ? symbolKey(refs[0].sym) : null;
      const st = (refSymKey ? structBySymKey.get(refSymKey) : undefined) ?? structByName.get(call.callee.name);
      if (st && retTy.kind === 'Struct') {
        const fieldVals = new Map<string, DkIrExpr>();
        let posIdx = 0;
        for (const arg of call.args) {
          if (arg.kind === 'NamedArg') {
            fieldVals.set(sanitizeCIdent(arg.name), lowerExpr(arg.value, typed, lexicalScope));
          } else {
            const targetField = st.fields[posIdx++];
            if (targetField) {
              fieldVals.set(targetField.name, lowerExpr(arg.value, typed, lexicalScope));
            }
          }
        }
        const initFields = st.fields.map((f) => ({
          name: f.name,
          value: fieldVals.get(f.name) ?? f.defaultInit ?? { kind: 'IntLit' as const, value: 0n, type: f.type },
        }));
        return {
          kind: 'StructInit',
          structCName: st.cName,
          fields: initFields,
          type: retTy,
        };
      }
    }

    const args = call.args.map((a) => lowerExpr(a.value, typed, lexicalScope));
    if (call.callee.kind === 'Ident') {
      const rawName = call.callee.name;
      if (UNARY_OPS.has(rawName) && args.length === 1) {
        return {
          kind: 'Unary',
          op: rawName === 'unary-' ? '-' : '!',
          operand: args[0],
          type: retTy,
        };
      }
      if (BINARY_OPS.has(rawName) && args.length === 2) {
        return {
          kind: 'Binary',
          op: rawName as '+' | '-' | '*' | '/' | '%' | '==' | '!=' | '<' | '<=' | '>' | '>=' | '&&' | '||',
          left: args[0],
          right: args[1],
          type: retTy,
        };
      }
      if (rawName === 'println' || rawName in M20_BUILTIN_SIGNATURES) {
        return {
          kind: 'Call',
          callee: rawName,
          isBuiltin: true,
          args,
          type: retTy,
          span: call.span,
        };
      }

      // Check if callee is a local closure variable / parameter (`Func`-typed)
      const cIdent = sanitizeCIdent(rawName);
      const localTy = lexicalScope.get(cIdent);
      if (localTy && localTy.kind === 'Func') {
        return {
          kind: 'IndirectCall',
          callee: { kind: 'Var', name: cIdent, type: localTy },
          args,
          type: retTy,
          span: call.span,
        };
      }

      const refs = typed.resolved.identRefs.get(call.callee);
      if (refs && refs.length > 0) {
        const k = symbolKey(refs[0].sym);
        const fnCName = fnNameBySymKey.get(k);
        if (fnCName) {
          return {
            kind: 'Call',
            callee: fnCName,
            isBuiltin: false,
            args,
            type: retTy,
            span: call.span,
          };
        }
      }
      return {
        kind: 'Call',
        callee: cIdent,
        isBuiltin: false,
        args,
        type: retTy,
        span: call.span,
      };
    }

    // Calling a general expression returning a closure (e.g., `makeAdder{5}{10}`)
    const calleeExpr = lowerExpr(call.callee, typed, lexicalScope);
    return {
      kind: 'IndirectCall',
      callee: calleeExpr,
      args,
      type: retTy,
      span: call.span,
    };
  };

  const lowerStmt = (
    stmt: Stmt,
    typed: TypedModule,
    isFnTail: boolean,
    fnRetTy: DkIrType,
    lexicalScope: Map<string, DkIrType>,
  ): DkIrStmt[] => {
    switch (stmt.kind) {
      case 'ValBind': {
        const init = lowerExpr(stmt.init, typed, lexicalScope);
        const name = sanitizeCIdent(stmt.name);
        lexicalScope.set(name, init.type);
        return [{ kind: 'Let', name, isMut: false, type: init.type, init }];
      }
      case 'MutBind': {
        const init = lowerExpr(stmt.init, typed, lexicalScope);
        const name = sanitizeCIdent(stmt.name);
        lexicalScope.set(name, init.type);
        return [{ kind: 'Let', name, isMut: true, type: init.type, init }];
      }
      case 'AssignStmt': {
        const value = lowerExpr(stmt.value, typed, lexicalScope);
        return [{ kind: 'Assign', name: sanitizeCIdent(stmt.target.name), value }];
      }
      case 'WhileStmt': {
        const cond = lowerExpr(stmt.cond, typed, lexicalScope);
        const loopScope = new Map(lexicalScope);
        const body = lowerBlock(stmt.body, typed, false, IR_UNIT, loopScope);
        return [{ kind: 'While', cond, body }];
      }
      case 'ReturnExpr':
        return [{ kind: 'Return', value: stmt.value ? lowerExpr(stmt.value, typed, lexicalScope) : null }];
      case 'ExprStmt': {
        if (stmt.expr.kind === 'IfExpr' && isFnTail && fnRetTy.kind !== 'Unit') {
          return [lowerIfStmt(stmt.expr, typed, true, fnRetTy, lexicalScope)];
        }
        if (stmt.expr.kind === 'IfExpr' && !isFnTail) {
          return [lowerIfStmt(stmt.expr, typed, false, IR_UNIT, lexicalScope)];
        }
        const e = lowerExpr(stmt.expr, typed, lexicalScope);
        if (isFnTail && fnRetTy.kind !== 'Unit') {
          return [{ kind: 'Return', value: e }];
        }
        return [{ kind: 'ExprStmt', expr: e }];
      }
      default:
        return [];
    }
  };

  const lowerBlock = (
    block: BlockExpr,
    typed: TypedModule,
    isFnBody: boolean,
    fnRetTy: DkIrType,
    lexicalScope: Map<string, DkIrType>,
  ): DkIrStmt[] => {
    const out: DkIrStmt[] = [];
    const hasResult = block.result.kind !== 'UnitLit';
    for (let i = 0; i < block.stmts.length; i++) {
      const isTail = isFnBody && !hasResult && i === block.stmts.length - 1;
      out.push(...lowerStmt(block.stmts[i], typed, isTail, fnRetTy, lexicalScope));
    }
    if (hasResult) {
      if (block.result.kind === 'IfExpr') {
        out.push(lowerIfStmt(block.result, typed, isFnBody, fnRetTy, lexicalScope));
      } else if (block.result.kind === 'ReturnExpr') {
        out.push({
          kind: 'Return',
          value: block.result.value ? lowerExpr(block.result.value, typed, lexicalScope) : null,
        });
      } else {
        const resExpr = lowerExpr(block.result, typed, lexicalScope);
        if (isFnBody && fnRetTy.kind !== 'Unit') {
          out.push({ kind: 'Return', value: resExpr });
        } else {
          out.push({ kind: 'ExprStmt', expr: resExpr });
        }
      }
    }
    return out;
  };

  const lowerIfStmt = (
    ifExpr: IfExpr,
    typed: TypedModule,
    isFnTail: boolean,
    fnRetTy: DkIrType,
    lexicalScope: Map<string, DkIrType>,
  ): DkIrStmt => {
    const cond = lowerExpr(ifExpr.cond, typed, lexicalScope);
    const thenBody = lowerBlock(ifExpr.thenBranch, typed, isFnTail, fnRetTy, new Map(lexicalScope));
    let elseBody: DkIrStmt[] = [];
    if (ifExpr.elseBranch.kind === 'BlockExpr') {
      elseBody = lowerBlock(ifExpr.elseBranch, typed, isFnTail, fnRetTy, new Map(lexicalScope));
    } else if (ifExpr.elseBranch.kind === 'IfExpr') {
      elseBody = [lowerIfStmt(ifExpr.elseBranch, typed, isFnTail, fnRetTy, lexicalScope)];
    }
    return { kind: 'If', cond, thenBody, elseBody };
  };

  const lowerContextDecl = (decl: ContextDecl, typed: TypedModule): void => {
    const sym = typed.resolved.declSymbols.get(decl);
    if (!sym) return;
    const key = symbolKey(sym);
    const placeholder = structBySymKey.get(key);
    if (!placeholder) return;

    const ctxRecord = typed.contextTypes?.get(key);
    const fields: DkIrStructField[] = [];
    const emptyScope = new Map<string, DkIrType>();
    for (const m of decl.members) {
      if (m.kind === 'AbstractDecl') {
        for (const fname of m.names) {
          const rf = ctxRecord?.fields.find((f) => f.name === fname);
          fields.push({
            name: sanitizeCIdent(fname),
            type: lowerType(rf?.type),
            defaultInit: null,
          });
        }
      } else if (m.kind === 'DefDecl') {
        const fSym = typed.resolved.declSymbols.get(m);
        const fTy = fSym ? typed.symbolTypes.get(symbolKey(fSym)) : undefined;
        if (fTy && fTy.kind === 'Func') continue; // skip methods in struct data layout
        fields.push({
          name: sanitizeCIdent(m.name),
          type: lowerType(fTy),
          defaultInit: lowerExpr(m.init, typed, emptyScope),
        });
      }
    }
    const finalized: DkIrStruct = { name: placeholder.name, cName: placeholder.cName, fields };
    structBySymKey.set(key, finalized);
    structByName.set(finalized.name, finalized);
    structs.push(finalized);
  };

  const lowerDefDecl = (decl: DefDecl, typed: TypedModule): void => {
    const sym = typed.resolved.declSymbols.get(decl);
    if (!sym) return;
    const key = symbolKey(sym);
    const ty = typed.symbolTypes.get(key);
    if (isPropType(ty)) return;

    const fnCName = fnNameBySymKey.get(key);
    if (fnCName && ty && ty.kind === 'Func') {
      const exp = getExportSymbol(decl.annotations, decl.name);
      const isKernel = decl.annotations.some((a) => a.name === 'kernel');
      const isPure = decl.annotations.some((a) => a.name === 'pure' || a.name === 'total');
      const params: DkIrParam[] = [];
      const fnScope = new Map<string, DkIrType>();
      if (decl.typeAnn && decl.typeAnn.kind === 'FunctionType') {
        for (let i = 0; i < decl.typeAnn.params.length; i++) {
          const p = decl.typeAnn.params[i];
          if (p.type.kind === 'UnitType') continue;
          const pTy = lowerType(ty.params[i]?.type);
          if (p.name === null && pTy.kind === 'Unit') continue;
          const pName = sanitizeCIdent(p.name ?? `p${i}`);
          params.push({ name: pName, type: pTy });
          fnScope.set(pName, pTy);
        }
      }
      const returnType = lowerType(ty.ret);
      const bodyStmts =
        decl.init.kind === 'BlockExpr'
          ? lowerBlock(decl.init, typed, true, returnType, fnScope)
          : returnType.kind === 'Unit'
            ? [{ kind: 'ExprStmt' as const, expr: lowerExpr(decl.init, typed, fnScope) }]
            : [{ kind: 'Return' as const, value: lowerExpr(decl.init, typed, fnScope) }];

      functions.push({
        name: decl.name,
        cName: fnCName,
        params,
        returnType,
        body: bodyStmts,
        isExport: exp.isExport,
        exportSymbol: exp.symbol,
        isKernel,
        isPure,
        closureEnvStruct: null,
        closureCaptures: [],
        span: decl.span,
      });
      return;
    }

    const gCName = globalNameBySymKey.get(key);
    if (gCName) {
      const init = lowerExpr(decl.init, typed, new Map());
      globals.push({
        name: decl.name,
        cName: gCName,
        type: lowerType(ty),
        init,
      });
    }
  };

  // Pass 2a: populate Context structs first so constructors know exact field layouts
  for (const loaded of project.modules) {
    for (const d of loaded.ast.decls) {
      if (d.kind === 'ContextDecl') lowerContextDecl(d, loaded.typed);
    }
    for (const st of loaded.ast.script) {
      if (st.kind === 'DeclStmt' && st.decl.kind === 'ContextDecl') {
        lowerContextDecl(st.decl, loaded.typed);
      }
    }
  }

  // Pass 2b: lower all module DefDecls in topological order
  for (const loaded of project.modules) {
    for (const d of loaded.ast.decls) {
      if (d.kind === 'DefDecl') lowerDefDecl(d, loaded.typed);
    }
    for (const st of loaded.ast.script) {
      if (st.kind === 'DeclStmt' && st.decl.kind === 'DefDecl') {
        lowerDefDecl(st.decl, loaded.typed);
      }
    }
  }

  // Lower entry module script as `mainBody`
  const mainScope = new Map<string, DkIrType>();
  for (const st of project.entry.ast.script) {
    if (st.kind === 'DeclStmt') continue; // already lowered in Pass 2a/2b
    mainBody.push(...lowerStmt(st, project.entry.typed, false, IR_UNIT, mainScope));
  }

  return {
    entryModule: project.entry.packageName ?? project.entry.filePath,
    structs,
    globals,
    functions,
    mainBody,
  };
}
