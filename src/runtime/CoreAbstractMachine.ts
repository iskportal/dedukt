import { registerM23HpcBuiltins } from './M23HpcBuiltins.ts';
import { registerSysIoBuiltins } from './SysIoBuiltins.ts';
import type { CallArg, CallExpr, CatchClause, Decl, Expr, InspectionExpr, Pattern, QuoteExpr, Stmt, WhenBranch } from '../ast/index.ts';
import { Atomic, CancellationError, Channel, ConcurrencyError, DeadlockError, Mutex, Scheduler, ScopeClosedError, type Task, type TaskScope } from '../concurrency/index.ts';
import type { NotationDetail, NotationInfo } from '../notation/index.ts';
import type { TypedModule } from '../semantics/index.ts';
import { symbolKey } from '../semantics/index.ts';
import type { ExactRational } from '../semantics/index.ts';
import type { Value } from './Value.ts';
import type { EnvBinding } from './EnvBinding.ts';
import type { Env } from './Env.ts';
import type { MutCell } from './MutCell.ts';
import type { Completion } from './Completion.ts';
import type { Frame } from './Frame.ts';
import type { EvalOptions } from './EvalOptions.ts';
import type { EvalResult } from './EvalResult.ts';
import type { Control } from './Control.ts';
import type { TaskExecState } from './TaskExecState.ts';
import { V_UNIT, makeErrorVal, concurrencyErrorToValue, isCancellationErrorVal, orderArgsByParamNames, evalUnaryMinus, evalArith, evalCmp, valuesEqual, formatRuntimeValue, liftRuntimeValue, notationInfoToValue, notationDetailToValue } from './eval.ts';

export class CoreAbstractMachine {
  private readonly typed: TypedModule;
  private readonly importedModules: readonly TypedModule[];
  private readonly stepLimit: number;
  private readonly scheduler: Scheduler;
  private readonly recordSchedulerTrace: boolean;
  private readonly store = new Map<number, MutCell>();
  private nextLoc = 1;
  private readonly stdout: string[] = [];
  private readonly stderr: string[] = [];
  private readonly argv: readonly string[];
  private gpuBuffers: Map<bigint, Float64Array>;
  private env: Env = new Map();
  private stack: Frame[] = [];
  private steps = 0;
  private currentTask: Task<Value> | null = null;

  constructor(typed: TypedModule, options: EvalOptions) {
    this.importedModules = options.importedModules ?? [];
    this.argv = options.argv ?? [];
    this.typed =
      this.importedModules.length > 0
        ? CoreAbstractMachine.mergeTypedModules(this.importedModules, typed)
        : typed;
    this.stepLimit = options.stepLimit ?? 100_000;
    this.recordSchedulerTrace = options.recordSchedulerTrace ?? false;
    this.scheduler = new Scheduler({
      seed: options.schedulerSeed,
      policy: options.schedulerPolicy,
      quantum: options.schedulerQuantum,
      stepLimit: this.stepLimit,
      recordTrace: this.recordSchedulerTrace,
    });
    this.installBuiltins(options.initialBuiltins);
  }

  private allocMut(value: Value): number {
    const loc = this.nextLoc++;
    this.store.set(loc, { value });
    return loc;
  }

  private installBuiltins(extra?: ReadonlyMap<string, Value>): void {
    const ops: [string, (args: readonly Value[]) => Value][] = [
      ['unary-', (a) => evalUnaryMinus(a[0])],
      ['!', (a) => ({ kind: 'BoolVal', value: !(a[0] as { value: boolean }).value })],
      ['+', (a) => evalArith('+', a[0], a[1])],
      ['-', (a) => evalArith('-', a[0], a[1])],
      ['*', (a) => evalArith('*', a[0], a[1])],
      ['/', (a) => evalArith('/', a[0], a[1])],
      ['%', (a) => evalArith('%', a[0], a[1])],
      ['<', (a) => evalCmp('<', a[0], a[1])],
      ['<=', (a) => evalCmp('<=', a[0], a[1])],
      ['>', (a) => evalCmp('>', a[0], a[1])],
      ['>=', (a) => evalCmp('>=', a[0], a[1])],
      ['==', (a) => ({ kind: 'BoolVal', value: valuesEqual(a[0], a[1]) })],
      ['!=', (a) => ({ kind: 'BoolVal', value: !valuesEqual(a[0], a[1]) })],
      ['lift', (a) => liftRuntimeValue(a[0])],
    ];
    for (const [name, impl] of ops) {
      this.env.set(`op:${name}`, { kind: 'Val', value: { kind: 'BuiltinFnVal', name, impl } });
    }
    const printlnVal: Value = {
      kind: 'BuiltinFnVal',
      name: 'println',
      impl: (args) => {
        this.stdout.push(args.map(formatRuntimeValue).join(' '));
        return V_UNIT;
      },
    };
    this.env.set('builtin:println', { kind: 'Val', value: printlnVal });
    this.env.set('op:println', { kind: 'Val', value: printlnVal });
    registerSysIoBuiltins(this.env, { stdout: this.stdout, stderr: this.stderr, argv: this.argv });
    const hpcState = registerM23HpcBuiltins(this.env);
    this.gpuBuffers = hpcState.gpuBuffers;

    const concBuiltins = [
      'taskScope',
      'checkCancelled',
      'atomic',
      'mutex',
      'channel',
      'Some',
      'None',
      'CancellationError',
      'ScopeClosedError',
      'LockError',
      'ChannelClosedError',
      'RuntimeError',
    ];
    for (const name of concBuiltins) {
      this.env.set(`op:${name}`, {
        kind: 'Val',
        value: {
          kind: 'BuiltinFnVal',
          name,
          impl: () => V_UNIT,
        },
      });
    }
    if (extra) {
      for (const [k, v] of extra) {
        this.env.set(`builtin:${k}`, { kind: 'Val', value: v });
      }
    }
  }

  run(): EvalResult {
    // 0. Initialize imported module declarations once in topological order ([EXEC-RUN-003], [EXEC-INIT-001])
    for (const imp of this.importedModules) {
      const impInit = this.initializeImportedModule(imp);
      if (impInit.kind === 'raise') {
        return {
          completion: impInit,
          value: null,
          raised: impInit.value,
          stdout: this.stdout,
      stderr: this.stderr,
          steps: this.steps,
          env: this.env,
        };
      }
    }

    // 1. Initialize entry module top-level declarations (templates, functions, values)
    const declInit = this.initializeDecls(this.typed.resolved.module.decls);
    if (declInit.kind === 'raise') {
      return {
        completion: declInit,
        value: null,
        raised: declInit.value,
        stdout: this.stdout,
      stderr: this.stderr,
        steps: this.steps,
        env: this.env,
      };
    }

    // 2. Execute top-level script statements sequentially ([EXEC-RUN-001])
    const script = this.typed.resolved.module.script;
    if (script.length === 0) {
      return {
        completion: { kind: 'val', value: V_UNIT },
        value: V_UNIT,
        raised: null,
        stdout: this.stdout,
      stderr: this.stderr,
        steps: this.steps,
        env: this.env,
      };
    }

    const firstStmt = script[0];
    const initialCtrl: Control =
      firstStmt.kind === 'ExprStmt'
        ? { tag: 'expr', node: firstStmt.expr }
        : { tag: 'stmt', node: firstStmt };
    const rootState: TaskExecState = {
      ctrl: initialCtrl,
      env: this.env,
      stack: [{ kind: 'ModuleScript', stmts: script, idx: 0 }],
    };
    const rootTask = this.scheduler.createRootTask<Value>(rootState);
    const comp = this.runSchedulerLoop(rootTask);
    this.env = rootState.env;

    const tracePart = this.recordSchedulerTrace
      ? { schedulerTrace: this.scheduler.getTrace() }
      : {};

    if (comp.kind === 'raise') {
      return {
        completion: comp,
        value: null,
        raised: comp.value,
        stdout: this.stdout,
      stderr: this.stderr,
        steps: this.steps,
        env: this.env,
        ...tracePart,
      };
    }

    return {
      completion: comp,
      value: comp.value,
      raised: null,
      stdout: this.stdout,
      stderr: this.stderr,
      steps: this.steps,
      env: this.env,
      ...tracePart,
    };
  }


  /**
   * `[EXEC-RUN-003]` & `[EXEC-INIT-001]`: Initializes top-level declarations and
   * top-level bindings (`ValBind`/`MutBind`/`MultiBind`) of an imported module
   * without executing any `ExprStmt` script statements.
   */
  private initializeImportedModule(imp: TypedModule): Completion {
    const declComp = this.initializeDecls(imp.resolved.module.decls);
    if (declComp.kind !== 'val') return declComp;

    // Pass 1: Bind function-typed ValBinds so mutual recursion works
    const script = imp.resolved.module.script;
    for (const st of script) {
      if (st.kind === 'ValBind' && st.typeAnn?.kind === 'FunctionType' && st.init.kind !== 'LambdaExpr') {
        const sym = this.typed.resolved.declSymbols.get(st);
        if (sym) {
          const params = st.typeAnn.params.map((p) => {
            const pSym = this.typed.resolved.paramSymbols.get(p);
            return { name: p.name, symKey: pSym ? symbolKey(pSym) : null };
          });
          this.env.set(symbolKey(sym), {
            kind: 'Val',
            value: { kind: 'ClosVal', params, body: st.init, env: this.env },
          });
        }
      }
    }

    // Pass 2: Evaluate non-function ValBind / MutBind / MultiBind initializers (skip ExprStmt!)
    for (const st of script) {
      if (st.kind === 'ValBind' && st.typeAnn?.kind === 'FunctionType' && st.init.kind !== 'LambdaExpr') {
        continue;
      }
      if (st.kind === 'ValBind' || st.kind === 'MutBind' || st.kind === 'MultiBind' || st.kind === 'DeclStmt') {
        const comp = this.runControl({ tag: 'stmt', node: st });
        if (comp.kind !== 'val') return comp;
      }
    }

    return { kind: 'val', value: V_UNIT };
  }

  private initializeDecls(decls: readonly Decl[]): Completion {
    // Pass 1: Bind ContextDecl constructors and function DefDecl closures
    // so mutual recursion works cleanly.
    for (const decl of decls) {
      if (decl.kind === 'ContextDecl') {
        const sym = this.typed.resolved.declSymbols.get(decl)!;
        const key = symbolKey(sym);
        const abstractFields: string[] = [];
        for (const m of decl.members) {
          if (m.kind === 'AbstractDecl') {
            for (const n of m.names) {
              if (n !== '_') abstractFields.push(n);
            }
          }
        }
        const ctor: Value = {
          kind: 'CtorVal',
          decl,
          symKey: key,
          abstractFields,
          env: this.env,
        };
        this.env.set(key, { kind: 'Val', value: ctor });
        // Also register concrete function members of this ContextDecl so `using`
        // and direct context calls can invoke them.
        for (const m of decl.members) {
          if (m.kind === 'DefDecl' && m.typeAnn?.kind === 'FunctionType') {
            const mSym = this.typed.resolved.declSymbols.get(m);
            if (mSym) {
              const params = m.typeAnn.params.map((p) => {
                const pSym = this.typed.resolved.paramSymbols.get(p);
                return { name: p.name, symKey: pSym ? symbolKey(pSym) : null };
              });
              this.env.set(symbolKey(mSym), {
                kind: 'Val',
                value: { kind: 'ClosVal', params, body: m.init, env: this.env },
              });
            }
          }
        }
      } else if (decl.kind === 'DefDecl' && decl.typeAnn?.kind === 'FunctionType') {
        const sym = this.typed.resolved.declSymbols.get(decl)!;
        const key = symbolKey(sym);
        const params = decl.typeAnn.params.map((p) => {
          const pSym = this.typed.resolved.paramSymbols.get(p);
          return { name: p.name, symKey: pSym ? symbolKey(pSym) : null };
        });
        const clos: Value = {
          kind: 'ClosVal',
          params,
          body: decl.init,
          env: this.env,
        };
        this.env.set(key, { kind: 'Val', value: clos });
      }
    }

    // Pass 2: Evaluate non-function DefDecl initializers (top-level and inside
    // concrete ContextDecls with no abstract fields) in textual order.
    for (const decl of decls) {
      if (decl.kind === 'DefDecl' && decl.typeAnn?.kind !== 'FunctionType') {
        const sym = this.typed.resolved.declSymbols.get(decl)!;
        const key = symbolKey(sym);
        const comp = this.runControl({ tag: 'expr', node: decl.init });
        if (comp.kind !== 'val') return comp;
        if (decl.isMut) {
          this.env.set(key, { kind: 'Ref', loc: this.allocMut(comp.value) });
        } else {
          this.env.set(key, { kind: 'Val', value: comp.value });
        }
      } else if (decl.kind === 'ContextDecl') {
        const hasAbstract = decl.members.some((m) => m.kind === 'AbstractDecl');
        if (!hasAbstract) {
          for (const m of decl.members) {
            if (m.kind === 'DefDecl' && m.typeAnn?.kind !== 'FunctionType') {
              const mSym = this.typed.resolved.declSymbols.get(m);
              if (mSym) {
                const mKey = symbolKey(mSym);
                const comp = this.runControl({ tag: 'expr', node: m.init });
                if (comp.kind !== 'val') return comp;
                if (m.isMut) {
                  this.env.set(mKey, { kind: 'Ref', loc: this.allocMut(comp.value) });
                } else {
                  this.env.set(mKey, { kind: 'Val', value: comp.value });
                }
              }
            } else if (m.kind === 'ContextDecl') {
              const nestedComp = this.initializeDecls([m]);
              if (nestedComp.kind !== 'val') return nestedComp;
            }
          }
        }
      }
    }

    return { kind: 'val', value: V_UNIT };
  }

  private runControl(initial: Control): Completion {
    let ctrl: Control = initial;

    while (true) {
      if (++this.steps > this.stepLimit) {
        return {
          kind: 'raise',
          value: { kind: 'StringVal', value: 'StepLimitExceededError' },
        };
      }

      if (ctrl.tag === 'expr') {
        ctrl = this.stepExpr(ctrl.node);
      } else if (ctrl.tag === 'stmt') {
        ctrl = this.stepStmt(ctrl.node);
      } else {
        const comp = ctrl.comp;
        if (this.stack.length === 0) {
          return comp;
        }
        ctrl = this.stepCompletion(comp);
      }
    }
  }

  private runNestedControl(initial: Control): Completion {
    const savedStack = this.stack;
    this.stack = [];
    try {
      return this.runControl(initial);
    } finally {
      this.stack = savedStack;
    }
  }


  private runSchedulerLoop(rootTask: Task<Value>): Completion {
    while (!rootTask.isFinished) {
      const task = this.scheduler.pickNextRunnable() as Task<Value> | null;
      if (task === null) {
        if (this.scheduler.hasBlockedTasks()) {
          const deadlock = new DeadlockError();
          return { kind: 'raise', value: concurrencyErrorToValue(deadlock) };
        }
        break;
      }

      const state = task.runtimeState as TaskExecState;
      this.currentTask = task;
      this.scheduler.setCurrentTask(task as Task<unknown>);
      this.env = state.env;
      this.stack = state.stack;

      let sliceSteps = 0;
      while (sliceSteps < this.scheduler.quantum && task.status === 'runnable') {
        this.steps = this.scheduler.incrementSteps();
        if (this.steps > this.stepLimit) {
          this.currentTask = null;
          this.scheduler.setCurrentTask(null);
          return {
            kind: 'raise',
            value: { kind: 'StringVal', value: 'StepLimitExceededError' },
          };
        }
        sliceSteps++;

        const ctrl = state.ctrl;
        if (ctrl.tag === 'expr') {
          state.ctrl = this.stepExpr(ctrl.node);
        } else if (ctrl.tag === 'stmt') {
          state.ctrl = this.stepStmt(ctrl.node);
        } else {
          const comp = ctrl.comp;
          if (this.stack.length === 0) {
            if (comp.kind === 'raise') {
              task.fail(comp.value, isCancellationErrorVal(comp.value));
            } else {
              task.complete(comp.value);
            }
            break;
          }
          state.ctrl = this.stepCompletion(comp);
        }
      }

      state.env = this.env;
      state.stack = this.stack;
      this.currentTask = null;
      this.scheduler.setCurrentTask(null);

      if (task.status === 'runnable') {
        this.scheduler.enqueue(task as Task<unknown>);
      }
    }

    if (rootTask.outcome) {
      if (rootTask.outcome.kind === 'value') {
        return { kind: 'val', value: rootTask.outcome.value };
      }
      return { kind: 'raise', value: rootTask.outcome.error as Value };
    }
    return { kind: 'val', value: V_UNIT };
  }

  private stepExpr(node: Expr): Control {
    switch (node.kind) {
      case 'IntLit':
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'IntVal', value: node.value } } };

      case 'FloatLit': {
        const exact: ExactRational | undefined = this.typed.exactLiterals.get(node);
        if (exact) {
          return {
            tag: 'comp',
            comp: { kind: 'val', value: { kind: 'ExactVal', num: exact.num, den: exact.den } },
          };
        }
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'FloatVal', value: node.value } } };
      }

      case 'BoolLit':
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'BoolVal', value: node.value } } };

      case 'CharLit':
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'CharVal', scalar: node.scalar } } };

      case 'StringLit':
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'StringVal', value: node.value } } };

      case 'UnitLit':
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };

      case 'Ident': {
        const refs = this.typed.resolved.identRefs.get(node);
        if (refs && refs.length === 1) {
          const entry = refs[0];
          if (entry.kind === 'BuiltinOp' || (entry.kind === 'BuiltinType' && entry.isCallable)) {
            const b = this.env.get(`op:${entry.name}`);
            if (b && b.kind === 'Val') return { tag: 'comp', comp: { kind: 'val', value: b.value } };
          }
          const k = symbolKey(entry.sym);
          const binding = this.env.get(k);
          if (binding) {
            return { tag: 'comp', comp: { kind: 'val', value: this.readBinding(binding) } };
          }
        }
        const builtin = this.env.get(`builtin:${node.name}`);
        if (builtin) {
          return { tag: 'comp', comp: { kind: 'val', value: this.readBinding(builtin) } };
        }
        return {
          tag: 'comp',
          comp: { kind: 'raise', value: { kind: 'StringVal', value: `UnboundSymbol:${node.name}` } },
        };
      }

      case 'TupleExpr': {
        if (node.elements.length === 0) {
          return { tag: 'comp', comp: { kind: 'val', value: { kind: 'TupleVal', elements: [] } } };
        }
        this.stack.push({ kind: 'TupleElems', elements: node.elements, idx: 0, acc: [] });
        return { tag: 'expr', node: node.elements[0] };
      }

      case 'BlockExpr': {
        this.stack.push({ kind: 'Scope', savedEnv: this.env });
        this.env = new Map(this.env);
        if (node.stmts.length === 0) {
          return { tag: 'expr', node: node.result };
        }
        this.stack.push({ kind: 'BlockSeq', stmts: node.stmts, idx: 0, result: node.result });
        return { tag: 'stmt', node: node.stmts[0] };
      }

      case 'IfExpr': {
        this.stack.push({ kind: 'If', thenBranch: node.thenBranch, elseBranch: node.elseBranch });
        return { tag: 'expr', node: node.cond };
      }

      case 'WhenExpr': {
        if (node.scrutinee) {
          this.stack.push({ kind: 'WhenScrut', branches: node.branches });
          return { tag: 'expr', node: node.scrutinee };
        }
        return this.tryWhenBranches(null, node.branches);
      }

      case 'LambdaExpr': {
        const params = node.params.map((p) => {
          const pSym = this.typed.resolved.paramSymbols.get(p);
          return { name: p.name, symKey: pSym ? symbolKey(pSym) : null };
        });
        const clos: Value = {
          kind: 'ClosVal',
          params,
          body: node.body,
          env: new Map(this.env),
        };
        return { tag: 'comp', comp: { kind: 'val', value: clos } };
      }

      case 'CallExpr': {
        // Handle UFCS receiver.method{args} cleanly
        if (node.callee.kind === 'MemberAccess') {
          const cands = this.typed.resolved.memberCandidates.get(node.callee);
          if (cands && cands.tier1Direct.length === 0 && (cands.tier2Lexical.length > 0 || cands.tier3Imported.length > 0)) {
            const extEntry = cands.tier2Lexical[0] ?? cands.tier3Imported[0];
            const extVal = this.env.get(symbolKey(extEntry.sym));
            if (extVal) {
              const allArgs: CallArg[] = [
                { kind: 'PositionalArg', value: node.callee.receiver, span: node.callee.receiver.span },
                ...node.args,
              ];
              return this.startCallArgs(this.readBinding(extVal), allArgs, node);
            }
          }
        }
        // Handle overloaded function calls by selecting first matching arity in env
        if (node.callee.kind === 'Ident') {
          const refs = this.typed.resolved.identRefs.get(node.callee);
          if (refs && refs.length > 1) {
            const match = refs.find((r) => {
              const b = this.env.get(symbolKey(r.sym));
              if (!b || b.kind !== 'Val' || b.value.kind !== 'ClosVal') return false;
              return b.value.params.length === node.args.length;
            });
            if (match) {
              const b = this.env.get(symbolKey(match.sym))!;
              return this.startCallArgs(this.readBinding(b), node.args, node);
            }
          }
        }
        this.stack.push({ kind: 'CallCallee', args: node.args, call: node });
        return { tag: 'expr', node: node.callee };
      }

      case 'MemberAccess': {
        this.stack.push({ kind: 'Member', member: node.member, memExpr: node });
        return { tag: 'expr', node: node.receiver };
      }

      case 'IndexExpr': {
        this.stack.push({ kind: 'IndexRecv', indices: node.indices });
        return { tag: 'expr', node: node.receiver };
      }

      case 'ReturnExpr': {
        this.stack.push({ kind: 'Return' });
        if (node.value) return { tag: 'expr', node: node.value };
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }

      case 'ThrowExpr': {
        this.stack.push({ kind: 'Throw' });
        return { tag: 'expr', node: node.value };
      }

      case 'TryExpr': {
        this.stack.push({
          kind: 'Try',
          catches: node.catches,
          finallyBlock: node.finallyBlock,
          savedEnv: this.env,
        });
        return { tag: 'expr', node: node.body };
      }

      case 'QuoteExpr': {
        const res = this.materializeQuotedExpr(node);
        return { tag: 'comp', comp: res };
      }

      case 'SpliceExpr': {
        return {
          tag: 'comp',
          comp: {
            kind: 'raise',
            value: { kind: 'StringVal', value: 'SpliceOutsideQuoteError' },
          },
        };
      }

      case 'InspectionExpr': {
        return {
          tag: 'comp',
          comp: { kind: 'val', value: this.evalInspectionExpr(node) },
        };
      }
    }
  }

  private materializeQuotedExpr(quote: QuoteExpr): Completion {
    const spliced = this.spliceQuotedNode(quote.inner, 1);
    if (spliced.kind === 'raise') return spliced;
    return { kind: 'val', value: { kind: 'ExprVal', node: spliced.node } };
  }

  private spliceQuotedNode(
    node: Expr,
    depth: number,
  ): { readonly kind: 'ok'; readonly node: Expr } | { readonly kind: 'raise'; readonly value: Value } {
    switch (node.kind) {
      case 'SpliceExpr': {
        if (depth === 1) {
          const savedStack = this.stack.splice(0, this.stack.length);
          const comp = this.runControl({ tag: 'expr', node: node.metaExpr });
          this.stack.push(...savedStack);
          if (comp.kind === 'raise') return comp;
          if (comp.kind !== 'val' || comp.value.kind !== 'ExprVal') {
            return {
              kind: 'raise',
              value: {
                kind: 'StringVal',
                value: `TypeError: splice expected ExprVal, got ${comp.kind === 'val' ? comp.value.kind : comp.kind}`,
              },
            };
          }
          return { kind: 'ok', node: comp.value.node };
        }
        const sub = this.spliceQuotedNode(node.metaExpr, depth - 1);
        if (sub.kind === 'raise') return sub;
        return { kind: 'ok', node: { ...node, metaExpr: sub.node } };
      }

      case 'QuoteExpr': {
        const sub = this.spliceQuotedNode(node.inner, depth + 1);
        if (sub.kind === 'raise') return sub;
        return { kind: 'ok', node: { ...node, inner: sub.node } };
      }

      case 'CallExpr': {
        const callee = this.spliceQuotedNode(node.callee, depth);
        if (callee.kind === 'raise') return callee;
        const args: CallArg[] = [];
        for (const a of node.args) {
          const av = this.spliceQuotedNode(a.value, depth);
          if (av.kind === 'raise') return av;
          args.push({ ...a, value: av.node });
        }
        return { kind: 'ok', node: { ...node, callee: callee.node, args } };
      }

      case 'TupleExpr': {
        const elements: Expr[] = [];
        for (const el of node.elements) {
          const r = this.spliceQuotedNode(el, depth);
          if (r.kind === 'raise') return r;
          elements.push(r.node);
        }
        return { kind: 'ok', node: { ...node, elements } };
      }

      case 'MemberAccess': {
        const recv = this.spliceQuotedNode(node.receiver, depth);
        if (recv.kind === 'raise') return recv;
        return { kind: 'ok', node: { ...node, receiver: recv.node } };
      }

      case 'IndexExpr': {
        const recv = this.spliceQuotedNode(node.receiver, depth);
        if (recv.kind === 'raise') return recv;
        const indices: Expr[] = [];
        for (const idx of node.indices) {
          const r = this.spliceQuotedNode(idx, depth);
          if (r.kind === 'raise') return r;
          indices.push(r.node);
        }
        return { kind: 'ok', node: { ...node, receiver: recv.node, indices } };
      }

      case 'IfExpr': {
        const cond = this.spliceQuotedNode(node.cond, depth);
        if (cond.kind === 'raise') return cond;
        const th = this.spliceQuotedNode(node.thenBranch, depth);
        if (th.kind === 'raise') return th;
        const el = this.spliceQuotedNode(node.elseBranch, depth);
        if (el.kind === 'raise') return el;
        return {
          kind: 'ok',
          node: {
            ...node,
            cond: cond.node,
            thenBranch: th.node as typeof node.thenBranch,
            elseBranch: el.node as typeof node.elseBranch,
          },
        };
      }

      case 'BlockExpr': {
        const stmts: Stmt[] = [];
        for (const s of node.stmts) {
          if (s.kind === 'ValBind' || s.kind === 'MutBind' || s.kind === 'MultiBind') {
            const init = this.spliceQuotedNode(s.init, depth);
            if (init.kind === 'raise') return init;
            stmts.push({ ...s, init: init.node });
          } else if (s.kind === 'ExprStmt') {
            const ex = this.spliceQuotedNode(s.expr, depth);
            if (ex.kind === 'raise') return ex;
            stmts.push({ ...s, expr: ex.node });
          } else {
            stmts.push(s);
          }
        }
        const res = this.spliceQuotedNode(node.result, depth);
        if (res.kind === 'raise') return res;
        return { kind: 'ok', node: { ...node, stmts, result: res.node } };
      }

      case 'LambdaExpr': {
        const body = this.spliceQuotedNode(node.body, depth);
        if (body.kind === 'raise') return body;
        return { kind: 'ok', node: { ...node, body: body.node as typeof node.body } };
      }

      default:
        return { kind: 'ok', node };
    }
  }

  private evalInspectionExpr(expr: InspectionExpr): Value {
    const items = this.typed.resolved.inspections.get(expr) ?? [];
    if (expr.level === 'summary') {
      return {
        kind: 'ListVal',
        elements: (items as readonly NotationInfo[]).map(notationInfoToValue),
      };
    }
    return {
      kind: 'ListVal',
      elements: (items as readonly NotationDetail[]).map(notationDetailToValue),
    };
  }

  private stepStmt(stmt: Stmt): Control {
    switch (stmt.kind) {
      case 'ValBind': {
        const sym = this.typed.resolved.declSymbols.get(stmt);
        this.stack.push({ kind: 'Bind', symKey: sym ? symbolKey(sym) : null, isMut: false });
        return { tag: 'expr', node: stmt.init };
      }
      case 'MutBind': {
        const sym = this.typed.resolved.declSymbols.get(stmt);
        this.stack.push({ kind: 'Bind', symKey: sym ? symbolKey(sym) : null, isMut: true });
        return { tag: 'expr', node: stmt.init };
      }
      case 'MultiBind': {
        const syms = this.typed.resolved.multiBindSymbols.get(stmt) ?? [];
        this.stack.push({
          kind: 'MultiBind',
          symKeys: syms.map((s) => (s ? symbolKey(s) : null)),
          isMut: stmt.isMut,
        });
        return { tag: 'expr', node: stmt.init };
      }
      case 'ReturnExpr':
        return this.stepExpr(stmt);
      case 'ThrowExpr':
        return this.stepExpr(stmt);
      case 'ExprStmt':
        this.stack.push({ kind: 'ExprStmt' });
        return { tag: 'expr', node: stmt.expr };
      case 'AssignStmt': {
        const refs = this.typed.resolved.identRefs.get(stmt.target);
        const sk = refs && refs.length > 0 ? symbolKey(refs[0].sym) : null;
        this.stack.push({ kind: 'Assign', symKey: sk });
        return { tag: 'expr', node: stmt.value };
      }
      case 'WhileStmt': {
        this.stack.push({ kind: 'WhileCond', cond: stmt.cond, body: stmt.body });
        return { tag: 'expr', node: stmt.cond };
      }
      case 'DeclStmt': {
        const savedStack = this.stack.splice(0);
        try {
          const comp = this.initializeDecls([stmt.decl]);
          this.stack.push(...savedStack);
          return { tag: 'comp', comp };
        } catch (err) {
          this.stack.push(...savedStack);
          throw err;
        }
      }
    }
  }

  private stepCompletion(comp: Completion): Control {
    const frame = this.stack.pop()!;

    // [OPSEM-ABR-001]: Abrupt completion unwinds frames until handler
    if (comp.kind === 'raise') {
      if (frame.kind === 'Scope' || frame.kind === 'Fn') {
        this.env = frame.savedEnv;
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'Unlock') {
        try {
          if (this.currentTask) {
            frame.mutex.release(this.currentTask as Task<unknown>);
          }
        } catch (err) {
          if (err instanceof ConcurrencyError) {
            return { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } };
          }
        }
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'Try') {
        this.env = frame.savedEnv;
        const matched = this.findMatchingCatch(frame.catches, comp.value);
        if (matched) {
          if (frame.finallyBlock) {
            this.stack.push({ kind: 'Fin', finallyBlock: frame.finallyBlock, savedEnv: frame.savedEnv });
          }
          this.stack.push({ kind: 'Scope', savedEnv: frame.savedEnv });
          const catchEnv = new Map(frame.savedEnv);
          const binderSym = this.typed.resolved.catchBinderSymbols.get(matched);
          if (binderSym) {
            catchEnv.set(symbolKey(binderSym), { kind: 'Val', value: comp.value });
          }
          this.env = catchEnv;
          return { tag: 'expr', node: matched.body };
        }
        if (frame.finallyBlock) {
          this.stack.push({ kind: 'Then', pending: comp });
          return { tag: 'expr', node: frame.finallyBlock };
        }
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'Fin') {
        this.env = frame.savedEnv;
        this.stack.push({ kind: 'Then', pending: comp });
        return { tag: 'expr', node: frame.finallyBlock };
      }
      if (frame.kind === 'Then') {
        // [RUN-EXN-002]: finally raising supersedes pending completion
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'TaskScope') {
        frame.scope.onBodyRaised(comp.value);
        return this.drainOrCloseTaskScope(frame.scope, comp);
      }
      if (frame.kind === 'TaskScopeDrain') {
        return this.finishTaskScope(frame.scope, frame.bodyCompletion);
      }
      return { tag: 'comp', comp };
    }

    if (comp.kind === 'ret') {
      if (frame.kind === 'Fn') {
        this.env = frame.savedEnv;
        return { tag: 'comp', comp: { kind: 'val', value: comp.value } };
      }
      if (frame.kind === 'Scope') {
        this.env = frame.savedEnv;
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'Unlock') {
        if (this.currentTask) {
          frame.mutex.release(this.currentTask as Task<unknown>);
        }
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'Try') {
        this.env = frame.savedEnv;
        if (frame.finallyBlock) {
          this.stack.push({ kind: 'Then', pending: comp });
          return { tag: 'expr', node: frame.finallyBlock };
        }
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'Fin') {
        this.env = frame.savedEnv;
        this.stack.push({ kind: 'Then', pending: comp });
        return { tag: 'expr', node: frame.finallyBlock };
      }
      if (frame.kind === 'Then') {
        return { tag: 'comp', comp };
      }
      if (frame.kind === 'TaskScope') {
        return this.drainOrCloseTaskScope(frame.scope, comp);
      }
      if (frame.kind === 'TaskScopeDrain') {
        return this.finishTaskScope(frame.scope, frame.bodyCompletion);
      }
      return { tag: 'comp', comp };
    }

    // Normal value completion: val(v)
    const val = comp.value;

    switch (frame.kind) {
      case 'Scope':
      case 'Fn':
        this.env = frame.savedEnv;
        return { tag: 'comp', comp };

      case 'ExprStmt':
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };

      case 'Return':
        return { tag: 'comp', comp: { kind: 'ret', value: val } };

      case 'Throw':
        return { tag: 'comp', comp: { kind: 'raise', value: val } };

      case 'Assign': {
        if (frame.symKey) {
          const b = this.env.get(frame.symKey);
          if (b && b.kind === 'Ref') {
            this.store.get(b.loc)!.value = val;
          }
        }
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }
      case 'WhileCond': {
        if (val.kind === 'BoolVal' && val.value) {
          this.stack.push({ kind: 'WhileBody', cond: frame.cond, body: frame.body });
          return { tag: 'expr', node: frame.body };
        }
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }
      case 'WhileBody': {
        this.stack.push({ kind: 'WhileCond', cond: frame.cond, body: frame.body });
        return { tag: 'expr', node: frame.cond };
      }
      case 'Bind': {
        if (frame.symKey) {
          if (frame.isMut) {
            this.env.set(frame.symKey, { kind: 'Ref', loc: this.allocMut(val) });
          } else {
            this.env.set(frame.symKey, { kind: 'Val', value: val });
          }
        }
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }

      case 'MultiBind': {
        // [DECL-MULTI-002]: initializer evaluated once; bind components in order
        if (val.kind !== 'TupleVal' || val.elements.length !== frame.symKeys.length) {
          return {
            tag: 'comp',
            comp: { kind: 'raise', value: { kind: 'StringVal', value: 'MultiBindRuntimeError' } },
          };
        }
        for (let i = 0; i < frame.symKeys.length; i++) {
          const k = frame.symKeys[i];
          if (!k) continue;
          if (frame.isMut) {
            this.env.set(k, { kind: 'Ref', loc: this.allocMut(val.elements[i]) });
          } else {
            this.env.set(k, { kind: 'Val', value: val.elements[i] });
          }
        }
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }

      case 'BlockSeq': {
        const nextIdx = frame.idx + 1;
        if (nextIdx < frame.stmts.length) {
          this.stack.push({
            kind: 'BlockSeq',
            stmts: frame.stmts,
            idx: nextIdx,
            result: frame.result,
          });
          return { tag: 'stmt', node: frame.stmts[nextIdx] };
        }
        return { tag: 'expr', node: frame.result };
      }

      case 'If': {
        if (val.kind === 'BoolVal' && val.value) {
          return { tag: 'expr', node: frame.thenBranch };
        }
        return { tag: 'expr', node: frame.elseBranch };
      }

      case 'WhenScrut':
        return this.tryWhenBranches(val, frame.branches);

      case 'WhenGuard': {
        if (val.kind === 'BoolVal' && val.value) {
          return { tag: 'expr', node: frame.branch.body };
        }
        this.env = frame.outerEnv;
        return this.tryWhenBranches(frame.scrutVal, frame.restBranches);
      }

      case 'TupleElems': {
        const acc = [...frame.acc, val];
        const nextIdx = frame.idx + 1;
        if (nextIdx < frame.elements.length) {
          this.stack.push({ kind: 'TupleElems', elements: frame.elements, idx: nextIdx, acc });
          return { tag: 'expr', node: frame.elements[nextIdx] };
        }
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'TupleVal', elements: acc } } };
      }

      case 'CallCallee':
        return this.startCallArgs(val, frame.args, frame.call);

      case 'CallArgs': {
        const evaluated = [...frame.evaluated, val];
        const nextIdx = frame.idx + 1;
        if (nextIdx < frame.args.length) {
          this.stack.push({
            kind: 'CallArgs',
            calleeVal: frame.calleeVal,
            args: frame.args,
            idx: nextIdx,
            evaluated,
            call: frame.call,
          });
          return { tag: 'expr', node: frame.args[nextIdx].value };
        }
        return this.applyCall(frame.calleeVal, frame.args, evaluated);
      }

      case 'Try': {
        this.env = frame.savedEnv;
        if (frame.finallyBlock) {
          this.stack.push({ kind: 'Then', pending: comp });
          return { tag: 'expr', node: frame.finallyBlock };
        }
        return { tag: 'comp', comp };
      }

      case 'Fin': {
        this.env = frame.savedEnv;
        this.stack.push({ kind: 'Then', pending: comp });
        return { tag: 'expr', node: frame.finallyBlock };
      }

      case 'Then': {
        return { tag: 'comp', comp: frame.pending };
      }

      case 'TaskScope': {
        return this.drainOrCloseTaskScope(frame.scope, comp);
      }

      case 'TaskScopeDrain': {
        return this.finishTaskScope(frame.scope, frame.bodyCompletion);
      }

      case 'Unlock': {
        try {
          if (this.currentTask) {
            frame.mutex.release(this.currentTask as Task<unknown>);
          }
        } catch (err) {
          if (err instanceof ConcurrencyError) {
            return { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } };
          }
        }
        return { tag: 'comp', comp };
      }

      case 'Member': {
        if (val.kind === 'CtxVal') {
          const field = val.fields.get(frame.member);
          if (field) {
            return { tag: 'comp', comp: { kind: 'val', value: this.readBinding(field) } };
          }
        }
        if (val.kind === 'ErrorVal') {
          if (frame.member === 'message') {
            return { tag: 'comp', comp: { kind: 'val', value: { kind: 'StringVal', value: val.message } } };
          }
          if (frame.member === 'suppressedCount') {
            return { tag: 'comp', comp: { kind: 'val', value: { kind: 'IntVal', value: BigInt(val.suppressed.length) } } };
          }
        }
        if (
          val.kind === 'TaskScopeVal' ||
          val.kind === 'TaskVal' ||
          val.kind === 'AtomicVal' ||
          val.kind === 'MutexVal' ||
          val.kind === 'ChannelVal' ||
          val.kind === 'OptionVal'
        ) {
          return {
            tag: 'comp',
            comp: { kind: 'val', value: { kind: 'BoundMethodVal', receiver: val, method: frame.member } },
          };
        }
        return {
          tag: 'comp',
          comp: { kind: 'raise', value: { kind: 'StringVal', value: `MissingField:${frame.member}` } },
        };
      }

      case 'IndexRecv': {
        this.stack.push({ kind: 'IndexArgs', recvVal: val, indices: frame.indices, idx: 0, acc: [] });
        return { tag: 'expr', node: frame.indices[0] };
      }

      case 'IndexArgs': {
        const acc = [...frame.acc, val];
        const nextIdx = frame.idx + 1;
        if (nextIdx < frame.indices.length) {
          this.stack.push({
            kind: 'IndexArgs',
            recvVal: frame.recvVal,
            indices: frame.indices,
            idx: nextIdx,
            acc,
          });
          return { tag: 'expr', node: frame.indices[nextIdx] };
        }
        if (frame.recvVal.kind === 'ListVal' && acc[0].kind === 'IntVal') {
          const i = Number(acc[0].value);
          if (i < 0 || i >= frame.recvVal.elements.length) {
            return {
              tag: 'comp',
              comp: { kind: 'raise', value: { kind: 'StringVal', value: 'IndexOutOfBoundsError' } },
            };
          }
          return { tag: 'comp', comp: { kind: 'val', value: frame.recvVal.elements[i] } };
        }
        return {
          tag: 'comp',
          comp: { kind: 'raise', value: { kind: 'StringVal', value: 'InvalidIndexError' } },
        };
      }

      case 'ModuleScript': {
        const nextIdx = frame.idx + 1;
        if (nextIdx < frame.stmts.length) {
          this.stack.push({ kind: 'ModuleScript', stmts: frame.stmts, idx: nextIdx });
          const nextStmt = frame.stmts[nextIdx];
          return nextStmt.kind === 'ExprStmt'
            ? { tag: 'expr', node: nextStmt.expr }
            : { tag: 'stmt', node: nextStmt };
        }
        return { tag: 'comp', comp };
      }
    }
  }

  private startCallArgs(calleeVal: Value, args: readonly CallArg[], call: CallExpr): Control {
    if (args.length === 0) {
      return this.applyCall(calleeVal, args, []);
    }
    this.stack.push({
      kind: 'CallArgs',
      calleeVal,
      args,
      idx: 0,
      evaluated: [],
      call,
    });
    return { tag: 'expr', node: args[0].value };
  }

  private applyCall(
    calleeVal: Value,
    rawArgs: readonly CallArg[],
    evaluatedArgs: readonly Value[],
  ): Control {
    if (calleeVal.kind === 'BuiltinFnVal') {
      const special = this.tryApplyConcurrencyBuiltin(calleeVal.name, rawArgs, evaluatedArgs);
      if (special !== null) return special;
      const hpcRes = this.tryApplyHpcBuiltin(calleeVal.name, evaluatedArgs);
      if (hpcRes !== null) return hpcRes;
      try {
        return { tag: 'comp', comp: { kind: 'val', value: calleeVal.impl(evaluatedArgs) } };
      } catch (err) {
        return {
          tag: 'comp',
          comp: {
            kind: 'raise',
            value: { kind: 'StringVal', value: err instanceof Error ? err.message : String(err) },
          },
        };
      }
    }

    if (calleeVal.kind === 'BoundMethodVal') {
      return this.applyBoundMethod(calleeVal.receiver, calleeVal.method, rawArgs, evaluatedArgs);
    }

    if (calleeVal.kind === 'ClosVal') {
      const ordered = rawArgs.length === 0 && evaluatedArgs.length > 0 ? [...evaluatedArgs] : orderArgsByParamNames(calleeVal.params, rawArgs, evaluatedArgs);
      this.stack.push({ kind: 'Fn', savedEnv: this.env });
      const callEnv: Env = new Map(calleeVal.env);
      for (let i = 0; i < calleeVal.params.length; i++) {
        const k = calleeVal.params[i].symKey;
        if (k) callEnv.set(k, { kind: 'Val', value: ordered[i] });
      }
      this.env = callEnv;
      return { tag: 'expr', node: calleeVal.body };
    }

    if (calleeVal.kind === 'CtorVal') {
      const fields = new Map<string, EnvBinding>();
      const absParams = calleeVal.abstractFields.map((n) => ({ name: n }));
      const ordered = orderArgsByParamNames(absParams, rawArgs, evaluatedArgs);

      const savedEnv = this.env;
      const ctxEnv: Env = new Map(calleeVal.env);
      let absIdx = 0;
      for (const m of calleeVal.decl.members) {
        if (m.kind === 'AbstractDecl') {
          const syms = this.typed.resolved.abstractSymbols.get(m) ?? [];
          for (let i = 0; i < m.names.length; i++) {
            const name = m.names[i];
            if (name === '_') continue;
            const v = ordered[absIdx++];
            const binding: EnvBinding = m.isMut
              ? { kind: 'Ref', loc: this.allocMut(v) }
              : { kind: 'Val', value: v };
            if (!m.isLocal) fields.set(name, binding);
            if (syms[i]) ctxEnv.set(symbolKey(syms[i]), binding);
          }
        }
      }

      // Initialize concrete members in textual order
      this.env = ctxEnv;
      for (const m of calleeVal.decl.members) {
        if (m.kind === 'DefDecl') {
          const mSym = this.typed.resolved.declSymbols.get(m)!;
          const mKey = symbolKey(mSym);
          let binding: EnvBinding;
          if (m.typeAnn?.kind === 'FunctionType') {
            const params = m.typeAnn.params.map((p) => {
              const pSym = this.typed.resolved.paramSymbols.get(p);
              return { name: p.name, symKey: pSym ? symbolKey(pSym) : null };
            });
            binding = { kind: 'Val', value: { kind: 'ClosVal', params, body: m.init, env: ctxEnv } };
          } else {
            const comp = this.runNestedControl({ tag: 'expr', node: m.init });
            if (comp.kind !== 'val') {
              this.env = savedEnv;
              return { tag: 'comp', comp };
            }
            binding = m.isMut
              ? { kind: 'Ref', loc: this.allocMut(comp.value) }
              : { kind: 'Val', value: comp.value };
          }
          ctxEnv.set(mKey, binding);
          if (!m.isLocal) fields.set(m.name, binding);
        }
      }
      this.env = savedEnv;

      const ctxVal: Value = {
        kind: 'CtxVal',
        symKey: calleeVal.symKey,
        name: calleeVal.decl.name,
        fields,
      };
      return { tag: 'comp', comp: { kind: 'val', value: ctxVal } };
    }

    return {
      tag: 'comp',
      comp: { kind: 'raise', value: { kind: 'StringVal', value: 'NotCallableError' } },
    };
  }

  private tryWhenBranches(
    scrutVal: Value | null,
    branches: readonly WhenBranch[],
  ): Control {
    for (let i = 0; i < branches.length; i++) {
      const branch = branches[i];
      const rest = branches.slice(i + 1);

      if (branch.isElse) {
        return { tag: 'expr', node: branch.body };
      }

      for (const pat of branch.patterns) {
        const bindings = new Map<string, Value>();
        if (this.matchPattern(pat, scrutVal, bindings)) {
          const outerEnv = this.env;
          const branchEnv = new Map(outerEnv);
          for (const [k, v] of bindings) {
            branchEnv.set(k, { kind: 'Val', value: v });
          }
          if (branch.guard) {
            this.stack.push({
              kind: 'WhenGuard',
              branch,
              restBranches: rest,
              scrutVal,
              outerEnv,
            });
            this.env = branchEnv;
            return { tag: 'expr', node: branch.guard };
          }
          this.stack.push({ kind: 'Scope', savedEnv: outerEnv });
          this.env = branchEnv;
          return { tag: 'expr', node: branch.body };
        }
      }
    }

    return {
      tag: 'comp',
      comp: { kind: 'raise', value: { kind: 'StringVal', value: 'MatchError' } },
    };
  }

  private matchPattern(
    pat: Pattern,
    val: Value | null,
    outBindings: Map<string, Value>,
  ): boolean {
    if (val === null) {
      // Subjectless when: evaluate pattern expr as Bool
      if (pat.kind === 'ExprPat') {
        const c = this.runNestedControl({ tag: 'expr', node: pat.expr });
        return c.kind === 'val' && c.value.kind === 'BoolVal' && c.value.value;
      }
      if (pat.kind === 'LitPat' && pat.literal.kind === 'BoolLit') {
        return pat.literal.value;
      }
      return false;
    }

    switch (pat.kind) {
      case 'WildPat':
        return true;

      case 'LitPat': {
        const c = this.runNestedControl({ tag: 'expr', node: pat.literal });
        return c.kind === 'val' && valuesEqual(val, c.value);
      }

      case 'BinderOrConstPat': {
        const ctorSym = this.typed.resolved.patternCtors.get(pat);
        if (ctorSym) {
          return val.kind === 'CtxVal' && val.symKey === symbolKey(ctorSym);
        }
        const binderSym = this.typed.resolved.patternBinders.get(pat);
        if (binderSym) {
          outBindings.set(symbolKey(binderSym), val);
        }
        return true;
      }

      case 'DestructPat': {
        const ctorSym = this.typed.resolved.patternCtors.get(pat);
        if (!ctorSym || val.kind !== 'CtxVal' || val.symKey !== symbolKey(ctorSym)) {
          return false;
        }
        const entry = this.typed.resolved.symbols.get(ctorSym);
        const fieldNames: string[] = [];
        if (entry?.declNode?.kind === 'ContextDecl') {
          for (const m of entry.declNode.members) {
            if (m.kind === 'AbstractDecl') {
              for (const n of m.names) if (n !== '_') fieldNames.push(n);
            }
          }
        }
        for (let i = 0; i < pat.subpats.length; i++) {
          const fname = fieldNames[i];
          const fb = fname ? val.fields.get(fname) : undefined;
          if (!fb) return false;
          if (!this.matchPattern(pat.subpats[i], this.readBinding(fb), outBindings)) {
            return false;
          }
        }
        return true;
      }

      case 'TypeTestPat': {
        if (pat.target.kind === 'NamedType') {
          const sym = this.typed.resolved.typeRefs.get(pat.target);
          if (sym && val.kind === 'CtxVal') {
            return val.symKey === symbolKey(sym);
          }
          const name = pat.target.name[pat.target.name.length - 1];
          if (name === 'Int64' || name === 'Int32' || name === 'Nat') return val.kind === 'IntVal';
          if (name === 'Bool') return val.kind === 'BoolVal';
          if (name === 'String') return val.kind === 'StringVal';
          if (name === 'Float64' || name === 'Float32') return val.kind === 'FloatVal';
          if (name === 'Real' || name === 'Rational') return val.kind === 'ExactVal';
        }
        return false;
      }

      case 'ExprPat': {
        const c = this.runNestedControl({ tag: 'expr', node: pat.expr });
        return c.kind === 'val' && valuesEqual(val, c.value);
      }

      case 'RangePat': {
        const c = this.runNestedControl({ tag: 'expr', node: pat.collection });
        if (c.kind !== 'val' || c.value.kind !== 'CtxVal') return false;
        const contains = c.value.fields.get('contains');
        if (!contains) return false;
        const fnVal = this.readBinding(contains);
        const savedStack = this.stack;
        this.stack = [];
        let callRes: Completion;
        try {
          const nextCtrl = this.applyCall(
            fnVal,
            [{ kind: 'PositionalArg', value: pat.collection, span: pat.span }],
            [val],
          );
          callRes = this.runControl(nextCtrl);
        } finally {
          this.stack = savedStack;
        }
        return callRes.kind === 'val' && callRes.value.kind === 'BoolVal' && callRes.value.value;
      }
    }
  }


  // --------------------------------------------------------------------------
  // Ch. 32 Structured Concurrency & Try/Catch Runtime Helpers
  // --------------------------------------------------------------------------

  private findMatchingCatch(catches: readonly CatchClause[], errVal: Value): CatchClause | null {
    for (const c of catches) {
      if (c.errorType.kind === 'NamedType') {
        const targetName = c.errorType.name[c.errorType.name.length - 1];
        if (targetName === 'Throwable' || targetName === 'Any') {
          return c;
        }
        if (errVal.kind === 'ErrorVal' && errVal.errorType === targetName) {
          return c;
        }
      }
    }
    return null;
  }

  private drainOrCloseTaskScope(scope: TaskScope, bodyComp: Completion): Control {
    if (!scope.hasActiveChildren) {
      return this.finishTaskScope(scope, bodyComp);
    }
    const owner = this.currentTask!;
    const ownerState = owner.runtimeState as TaskExecState;
    this.stack.push({ kind: 'TaskScopeDrain', scope, bodyCompletion: bodyComp });
    scope.waitAllChildren(() => {
      ownerState.ctrl = { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      this.scheduler.wakeTask(owner as Task<unknown>, `scope-drained#${scope.id}`);
    });
    return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
  }

  private finishTaskScope(scope: TaskScope, bodyComp: Completion): Control {
    scope.close();
    if (scope.didBodyRaiseFirst()) {
      return { tag: 'comp', comp: { kind: 'raise', value: scope.getBodyError() as Value } };
    }
    const childErr = scope.getFirstChildError();
    if (childErr.hasError) {
      const firstVal = childErr.error as Value;
      if (firstVal.kind === 'ErrorVal' && childErr.suppressed.length > 0) {
        const merged: Value = {
          kind: 'ErrorVal',
          errorType: firstVal.errorType,
          message: firstVal.message,
          suppressed: [...firstVal.suppressed, ...(childErr.suppressed as Value[])],
        };
        return { tag: 'comp', comp: { kind: 'raise', value: merged } };
      }
      return { tag: 'comp', comp: { kind: 'raise', value: firstVal } };
    }
    return { tag: 'comp', comp: bodyComp };
  }


  private invokeClosureSync(clos: Value, args: readonly Value[]): Value {
    if (clos.kind !== 'ClosVal') {
      throw new Error(`expected function/closure value, got ${clos.kind}`);
    }
    const savedEnv = this.env;
    const savedStack = this.stack;
    const callEnv = new Map(clos.env);
    for (let i = 0; i < clos.params.length; i++) {
      const p = clos.params[i];
      if (p.symKey && i < args.length) {
        callEnv.set(p.symKey, { kind: 'Val', value: args[i] });
      }
    }
    this.env = callEnv;
    this.stack = [];
    let ctrl: Control = { tag: 'expr', node: clos.body };
    try {
      while (true) {
        if (++this.steps > this.stepLimit) {
          throw new Error('StepLimitExceededError');
        }
        if (ctrl.tag === 'expr') {
          ctrl = this.stepExpr(ctrl.node);
        } else if (ctrl.tag === 'stmt') {
          ctrl = this.stepStmt(ctrl.node);
        } else {
          const comp = ctrl.comp;
          if (this.stack.length === 0) {
            if (comp.kind === 'raise') {
              throw new Error('closure raised exception');
            }
            return comp.value;
          }
          ctrl = this.stepCompletion(comp);
        }
      }
    } finally {
      this.env = savedEnv;
      this.stack = savedStack;
    }
  }

  private tryApplyHpcBuiltin(name: string, args: readonly Value[]): Control | null {
    if (name === 'hpcParFor') {
      const n = args[0]?.kind === 'IntVal' ? Number(args[0].value) : 0;
      const body = args[1];
      for (let i = 0; i < n; i++) {
        this.invokeClosureSync(body, [{ kind: 'IntVal', value: BigInt(i) }]);
      }
      return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
    }
    if (name === 'hpcParReduceF64') {
      const n = args[0]?.kind === 'IntVal' ? Number(args[0].value) : 0;
      const body = args[1];
      const vals = new Float64Array(Math.max(0, n));
      for (let i = 0; i < n; i++) {
        const v = this.invokeClosureSync(body, [{ kind: 'IntVal', value: BigInt(i) }]);
        vals[i] = v.kind === 'FloatVal' ? v.value : v.kind === 'IntVal' ? Number(v.value) : 0.0;
      }
      const treeSum = (lo: number, hi: number): number => {
        const len = hi - lo;
        if (len <= 0) return 0.0;
        if (len === 1) return vals[lo];
        const mid = lo + (len >> 1);
        return treeSum(lo, mid) + treeSum(mid, hi);
      };
      return { tag: 'comp', comp: { kind: 'val', value: { kind: 'FloatVal', value: treeSum(0, n) } } };
    }
    if (name === 'gpuDispatch1DF64') {
      const kernel = args[0];
      const inId = args[1]?.kind === 'IntVal' ? args[1].value : 0n;
      const outId = args[2]?.kind === 'IntVal' ? args[2].value : 0n;
      const inBuf = this.gpuBuffers.get(inId);
      const outBuf = this.gpuBuffers.get(outId);
      if (inBuf && outBuf) {
        const n = Math.min(inBuf.length, outBuf.length);
        for (let i = 0; i < n; i++) {
          const v = this.invokeClosureSync(kernel, [{ kind: 'FloatVal', value: inBuf[i] }]);
          outBuf[i] = v.kind === 'FloatVal' ? v.value : 0.0;
        }
      }
      return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
    }
    if (name === 'gpuDispatch2In1DF64') {
      const kernel = args[0];
      const inAId = args[1]?.kind === 'IntVal' ? args[1].value : 0n;
      const inBId = args[2]?.kind === 'IntVal' ? args[2].value : 0n;
      const outId = args[3]?.kind === 'IntVal' ? args[3].value : 0n;
      const inA = this.gpuBuffers.get(inAId);
      const inB = this.gpuBuffers.get(inBId);
      const outBuf = this.gpuBuffers.get(outId);
      if (inA && inB && outBuf) {
        const n = Math.min(inA.length, inB.length, outBuf.length);
        for (let i = 0; i < n; i++) {
          const v = this.invokeClosureSync(kernel, [
            { kind: 'FloatVal', value: inA[i] },
            { kind: 'FloatVal', value: inB[i] },
          ]);
          outBuf[i] = v.kind === 'FloatVal' ? v.value : 0.0;
        }
      }
      return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
    }
    return null;
  }

  private tryApplyConcurrencyBuiltin(
    name: string,
    rawArgs: readonly CallArg[],
    evaluatedArgs: readonly Value[],
  ): Control | null {
    switch (name) {
      case 'taskScope': {
        const bodyFn = evaluatedArgs[0];
        if (!bodyFn || bodyFn.kind !== 'ClosVal') {
          return {
            tag: 'comp',
            comp: { kind: 'raise', value: makeErrorVal('RuntimeError', 'taskScope expects a closure') },
          };
        }
        const owner = this.currentTask!;
        const scope = this.scheduler.openScope(owner as Task<unknown>);
        this.stack.push({ kind: 'TaskScope', scope });
        const scopeVal: Value = { kind: 'TaskScopeVal', scope };
        return this.applyCall(bodyFn, [], [scopeVal]);
      }

      case 'checkCancelled': {
        if (this.currentTask && this.currentTask.isCancelled) {
          return {
            tag: 'comp',
            comp: {
              kind: 'raise',
              value: concurrencyErrorToValue(
                new CancellationError(`Task #${this.currentTask.id} was cancelled`),
              ),
            },
          };
        }
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }

      case 'atomic': {
        const atom = new Atomic<Value>(evaluatedArgs[0] ?? V_UNIT, valuesEqual);
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'AtomicVal', atomic: atom } } };
      }

      case 'mutex': {
        const mtx = new Mutex<Value>(evaluatedArgs[0] ?? V_UNIT);
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'MutexVal', mutex: mtx } } };
      }

      case 'channel': {
        let cap = Number.POSITIVE_INFINITY;
        if (evaluatedArgs.length >= 1) {
          const a0 = evaluatedArgs[0];
          if (a0.kind === 'IntVal') cap = Number(a0.value);
        }
        const ch = new Channel<Value>(cap);
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'ChannelVal', channel: ch } } };
      }

      case 'Some': {
        return {
          tag: 'comp',
          comp: { kind: 'val', value: { kind: 'OptionVal', isSome: true, value: evaluatedArgs[0] ?? V_UNIT } },
        };
      }

      case 'None': {
        return {
          tag: 'comp',
          comp: { kind: 'val', value: { kind: 'OptionVal', isSome: false, value: null } },
        };
      }

      case 'CancellationError':
      case 'ScopeClosedError':
      case 'LockError':
      case 'ChannelClosedError':
      case 'RuntimeError': {
        const msgVal = evaluatedArgs[0];
        const msg = msgVal && msgVal.kind === 'StringVal' ? msgVal.value : name;
        return {
          tag: 'comp',
          comp: { kind: 'val', value: makeErrorVal(name, msg) },
        };
      }

      default:
        void rawArgs;
        return null;
    }
  }

  private applyBoundMethod(
    receiver: Value,
    method: string,
    _rawArgs: readonly CallArg[],
    evaluatedArgs: readonly Value[],
  ): Control {
    const task = this.currentTask;
    const taskState = task ? (task.runtimeState as TaskExecState) : null;

    if (receiver.kind === 'TaskScopeVal' && method === 'spawn') {
      const workFn = evaluatedArgs[0];
      if (!workFn || workFn.kind !== 'ClosVal') {
        return {
          tag: 'comp',
          comp: { kind: 'raise', value: makeErrorVal('RuntimeError', 'TaskScope.spawn expects a closure') },
        };
      }
      if (!receiver.scope.isOpen) {
        return {
          tag: 'comp',
          comp: {
            kind: 'raise',
            value: concurrencyErrorToValue(
              new ScopeClosedError(`Cannot spawn on closed TaskScope #${receiver.scope.id}`),
            ),
          },
        };
      }
      const callEnv: Env = new Map(workFn.env);
      if (workFn.params.length === 1 && workFn.params[0].symKey) {
        callEnv.set(workFn.params[0].symKey, { kind: 'Val', value: V_UNIT });
      }
      const childState: TaskExecState = {
        ctrl: { tag: 'expr', node: workFn.body },
        env: callEnv,
        stack: [{ kind: 'Fn', savedEnv: workFn.env }],
      };
      const childTask = receiver.scope.spawn<Value>('spawned', childState);
      return { tag: 'comp', comp: { kind: 'val', value: { kind: 'TaskVal', task: childTask } } };
    }

    if (receiver.kind === 'TaskVal') {
      if (method === 'cancel') {
        receiver.task.cancel();
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }
      if (method === 'await') {
        if (task && task.isCancelled) {
          return {
            tag: 'comp',
            comp: {
              kind: 'raise',
              value: concurrencyErrorToValue(
                new CancellationError(`Task #${task.id} cancelled at await`),
              ),
            },
          };
        }
        let immediate: Control | null = null;
        const done = receiver.task.registerAwaiter(
          task! as Task<unknown>,
          (outcome) => {
            const ctrl: Control =
              outcome.kind === 'value'
                ? { tag: 'comp', comp: { kind: 'val', value: outcome.value } }
                : { tag: 'comp', comp: { kind: 'raise', value: outcome.error as Value } };
            if (task && task.status === 'blocked') {
              taskState!.ctrl = ctrl;
              this.scheduler.wakeTask(task! as Task<unknown>, `await-done#${receiver.task.id}`);
            } else {
              immediate = ctrl;
            }
          },
          () => {
            taskState!.ctrl = {
              tag: 'comp',
              comp: {
                kind: 'raise',
                value: concurrencyErrorToValue(
                  new CancellationError(`Task #${task.id} cancelled while awaiting`),
                ),
              },
            };
            this.scheduler.wakeTask(task! as Task<unknown>, 'await-cancelled');
          },
        );
        if (done && immediate !== null) return immediate;
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }
    }

    if (receiver.kind === 'AtomicVal') {
      if (method === 'load') {
        return { tag: 'comp', comp: { kind: 'val', value: receiver.atomic.load() } };
      }
      if (method === 'store') {
        receiver.atomic.store(evaluatedArgs[0] ?? V_UNIT);
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }
      if (method === 'compareAndSet') {
        const ok = receiver.atomic.compareAndSet(evaluatedArgs[0], evaluatedArgs[1]);
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'BoolVal', value: ok } } };
      }
    }

    if (receiver.kind === 'MutexVal') {
      if (method === 'lock') {
        try {
          const status = receiver.mutex.acquireOrBlock(task! as Task<unknown>, (err) => {
            taskState!.ctrl = err
              ? { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } }
              : { tag: 'comp', comp: { kind: 'val', value: receiver.mutex.getGuarded() } };
            this.scheduler.wakeTask(task! as Task<unknown>, 'mutex-lock-wake');
          });
          if (status === 'acquired') {
            return { tag: 'comp', comp: { kind: 'val', value: receiver.mutex.getGuarded() } };
          }
          return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
        } catch (err) {
          if (err instanceof ConcurrencyError) {
            return { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } };
          }
          throw err;
        }
      }
      if (method === 'unlock') {
        try {
          receiver.mutex.release(task! as Task<unknown>);
          return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
        } catch (err) {
          if (err instanceof ConcurrencyError) {
            return { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } };
          }
          throw err;
        }
      }
      if (method === 'withLock') {
        const fnVal = evaluatedArgs[0];
        if (!fnVal || fnVal.kind !== 'ClosVal') {
          return {
            tag: 'comp',
            comp: { kind: 'raise', value: makeErrorVal('RuntimeError', 'Mutex.withLock expects a closure') },
          };
        }
        try {
          const status = receiver.mutex.acquireOrBlock(task! as Task<unknown>, (err) => {
            if (err) {
              taskState!.ctrl = {
                tag: 'comp',
                comp: { kind: 'raise', value: concurrencyErrorToValue(err) },
              };
            } else {
              taskState!.stack.push({ kind: 'Unlock', mutex: receiver.mutex });
              taskState!.stack.push({ kind: 'Fn', savedEnv: taskState!.env });
              const callEnv: Env = new Map(fnVal.env);
              if (fnVal.params.length >= 1 && fnVal.params[0].symKey) {
                callEnv.set(fnVal.params[0].symKey, { kind: 'Val', value: receiver.mutex.getGuarded() });
              }
              taskState!.env = callEnv;
              taskState!.ctrl = { tag: 'expr', node: fnVal.body };
            }
            this.scheduler.wakeTask(task! as Task<unknown>, 'mutex-withlock-wake');
          });
          if (status === 'acquired') {
            this.stack.push({ kind: 'Unlock', mutex: receiver.mutex });
            return this.applyCall(fnVal, [], [receiver.mutex.getGuarded()]);
          }
          return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
        } catch (err) {
          if (err instanceof ConcurrencyError) {
            return { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } };
          }
          throw err;
        }
      }
    }

    if (receiver.kind === 'ChannelVal') {
      if (method === 'send') {
        const valToSend = evaluatedArgs[0] ?? V_UNIT;
        try {
          const status = receiver.channel.sendOrBlock(task! as Task<unknown>, valToSend, (err) => {
            taskState!.ctrl = err
              ? { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } }
              : { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
            this.scheduler.wakeTask(task! as Task<unknown>, 'channel-send-wake');
          });
          if (status === 'sent') {
            return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
          }
          return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
        } catch (err) {
          if (err instanceof ConcurrencyError) {
            return { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } };
          }
          throw err;
        }
      }
      if (method === 'receive') {
        try {
          const res = receiver.channel.receiveOrBlock(task! as Task<unknown>, (opt, err) => {
            taskState!.ctrl = err
              ? { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } }
              : {
                  tag: 'comp',
                  comp: {
                    kind: 'val',
                    value: { kind: 'OptionVal', isSome: opt.isSome, value: opt.value },
                  },
                };
            this.scheduler.wakeTask(task! as Task<unknown>, 'channel-recv-wake');
          });
          if (res.status === 'received') {
            return {
              tag: 'comp',
              comp: {
                kind: 'val',
                value: { kind: 'OptionVal', isSome: res.result.isSome, value: res.result.value },
              },
            };
          }
          return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
        } catch (err) {
          if (err instanceof ConcurrencyError) {
            return { tag: 'comp', comp: { kind: 'raise', value: concurrencyErrorToValue(err) } };
          }
          throw err;
        }
      }
      if (method === 'close') {
        receiver.channel.close();
        return { tag: 'comp', comp: { kind: 'val', value: V_UNIT } };
      }
    }

    if (receiver.kind === 'OptionVal') {
      if (method === 'isSome') {
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'BoolVal', value: receiver.isSome } } };
      }
      if (method === 'isNone') {
        return { tag: 'comp', comp: { kind: 'val', value: { kind: 'BoolVal', value: !receiver.isSome } } };
      }
      if (method === 'unwrap') {
        if (receiver.isSome && receiver.value !== null) {
          return { tag: 'comp', comp: { kind: 'val', value: receiver.value } };
        }
        return {
          tag: 'comp',
          comp: { kind: 'raise', value: makeErrorVal('RuntimeError', 'Called unwrap on None') },
        };
      }
      if (method === 'unwrapOr') {
        return {
          tag: 'comp',
          comp: {
            kind: 'val',
            value: receiver.isSome && receiver.value !== null ? receiver.value : (evaluatedArgs[0] ?? V_UNIT),
          },
        };
      }
    }

    return {
      tag: 'comp',
      comp: { kind: 'raise', value: makeErrorVal('RuntimeError', `Unknown method '${method}' on ${receiver.kind}`) },
    };
  }


  private static mergeTypedModules(
    imported: readonly TypedModule[],
    entry: TypedModule,
  ): TypedModule {
    const all = [...imported, entry];
    const mergeMap = <K, V>(pick: (m: TypedModule) => Map<K, V>): Map<K, V> => {
      const out = new Map<K, V>();
      for (const m of all) {
        for (const [k, v] of pick(m)) out.set(k, v);
      }
      return out;
    };
    const mergedResolved = {
      ...entry.resolved,
      declSymbols: mergeMap((m) => m.resolved.declSymbols),
      multiBindSymbols: mergeMap((m) => m.resolved.multiBindSymbols),
      abstractSymbols: mergeMap((m) => m.resolved.abstractSymbols),
      identRefs: mergeMap((m) => m.resolved.identRefs),
      typeRefs: mergeMap((m) => m.resolved.typeRefs),
      sealedVariantRefs: mergeMap((m) => m.resolved.sealedVariantRefs),
      memberCandidates: mergeMap((m) => m.resolved.memberCandidates),
      patternCtors: mergeMap((m) => m.resolved.patternCtors),
      patternBinders: mergeMap((m) => m.resolved.patternBinders),
      paramSymbols: mergeMap((m) => m.resolved.paramSymbols),
      typeParamSymbols: mergeMap((m) => m.resolved.typeParamSymbols),
      catchBinderSymbols: mergeMap((m) => m.resolved.catchBinderSymbols),
      inspections: mergeMap((m) => m.resolved.inspections),
    };
    return {
      resolved: mergedResolved,
      exprTypes: mergeMap((m) => m.exprTypes),
      symbolTypes: mergeMap((m) => m.symbolTypes),
      exactLiterals: mergeMap((m) => m.exactLiterals),
      injections: mergeMap((m) => m.injections),
    };
  }

  private readBinding(b: EnvBinding): Value {
    if (b.kind === 'Val') return b.value;
    return this.store.get(b.loc)!.value;
  }
}
