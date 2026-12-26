import type { SourceSpan } from '../diagnostics/index.ts';
import type { KLevelZero } from './KLevelZero.ts';
import type { KLevelVar } from './KLevelVar.ts';
import type { KLevelSucc } from './KLevelSucc.ts';
import type { KLevelMax } from './KLevelMax.ts';
import type { KLevel } from './KLevel.ts';
import type { KLevelConstraint } from './KLevelConstraint.ts';
import type { KPropSort } from './KPropSort.ts';
import type { KTypeSort } from './KTypeSort.ts';
import type { KSort } from './KSort.ts';
import type { KVar } from './KVar.ts';
import type { KSortTerm } from './KSortTerm.ts';
import type { KPi } from './KPi.ts';
import type { KLam } from './KLam.ts';
import type { KApp } from './KApp.ts';
import type { KLet } from './KLet.ts';
import type { KSigma } from './KSigma.ts';
import type { KPair } from './KPair.ts';
import type { KFst } from './KFst.ts';
import type { KSnd } from './KSnd.ts';
import type { KUnit } from './KUnit.ts';
import type { KStar } from './KStar.ts';
import type { KConst } from './KConst.ts';
import type { KInd } from './KInd.ts';
import type { KCon } from './KCon.ts';
import type { KElim } from './KElim.ts';
import type { KExprType } from './KExprType.ts';
import type { KQuote } from './KQuote.ts';
import type { KSplice } from './KSplice.ts';
import type { KTerm } from './KTerm.ts';
import type { KCtx } from './KCtx.ts';
import type { KParamBinder } from './KParamBinder.ts';
import type { KernelEnv } from './KernelEnv.ts';

export const K_LZERO: KLevelZero = { kind: 'KLevelZero' };

export const kLVar = (name: string): KLevelVar => ({ kind: 'KLevelVar', name });

export function kLSucc(of: KLevel, k = 1): KLevel {
  let cur = of;
  for (let i = 0; i < k; i++) {
    cur = { kind: 'KLevelSucc', of: cur };
  }
  return cur;
}

export const kLNat = (n: number): KLevel => {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`Universe level must be a non-negative integer, got ${n}`);
  }
  return kLSucc(K_LZERO, n);
};

export const kLMax = (left: KLevel, right: KLevel): KLevelMax => ({
  kind: 'KLevelMax',
  left,
  right,
});

export function kConstraint(
  lhs: KLevel,
  op: '<=' | '<',
  rhs: KLevel,
  span?: SourceSpan,
): KLevelConstraint {
  return { lhs, rhs, strict: op === '<', span };
}

export function substLevel(level: KLevel, env: ReadonlyMap<string, KLevel>): KLevel {
  switch (level.kind) {
    case 'KLevelZero':
      return level;
    case 'KLevelVar':
      return env.get(level.name) ?? level;
    case 'KLevelSucc':
      return { kind: 'KLevelSucc', of: substLevel(level.of, env) };
    case 'KLevelMax':
      return {
        kind: 'KLevelMax',
        left: substLevel(level.left, env),
        right: substLevel(level.right, env),
      };
  }
}

export function freeLevelVars(level: KLevel, acc: Set<string> = new Set()): Set<string> {
  switch (level.kind) {
    case 'KLevelZero':
      return acc;
    case 'KLevelVar':
      acc.add(level.name);
      return acc;
    case 'KLevelSucc':
      return freeLevelVars(level.of, acc);
    case 'KLevelMax':
      freeLevelVars(level.left, acc);
      freeLevelVars(level.right, acc);
      return acc;
  }
}

export function levelsStructurallyEqual(a: KLevel, b: KLevel): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'KLevelZero':
      return true;
    case 'KLevelVar':
      return a.name === (b as KLevelVar).name;
    case 'KLevelSucc':
      return levelsStructurallyEqual(a.of, (b as KLevelSucc).of);
    case 'KLevelMax':
      return (
        levelsStructurallyEqual(a.left, (b as KLevelMax).left) &&
        levelsStructurallyEqual(a.right, (b as KLevelMax).right)
      );
  }
}

export function formatKLevel(level: KLevel): string {
  let offset = 0;
  let cur: KLevel = level;
  while (cur.kind === 'KLevelSucc') {
    offset++;
    cur = cur.of;
  }
  if (cur.kind === 'KLevelZero') return String(offset);
  const base =
    cur.kind === 'KLevelVar'
      ? cur.name
      : `max(${formatKLevel(cur.left)}, ${formatKLevel(cur.right)})`;
  return offset === 0 ? base : `${base} + ${offset}`;
}

export const K_PROP: KPropSort = { kind: 'Prop' };

export const kTypeSort = (level: KLevel): KTypeSort => ({ kind: 'Type', level });

export const K_TYPE0: KTypeSort = kTypeSort(K_LZERO);

/** `Prop : Type 0`, `Type l : Type (l + 1)` (`Kernel.lean` `axiomSort`). */
export function axiomSort(s: KSort): KTypeSort {
  return s.kind === 'Prop' ? K_TYPE0 : kTypeSort(kLSucc(s.level));
}

/**
 * Impredicative `Pi` sort rule (Ch. 24.4 & `Kernel.lean` `sortOfPi`).
 */
export function sortOfPi(s1: KSort, s2: KSort): KSort {
  if (s2.kind === 'Prop') return K_PROP;
  if (s1.kind === 'Prop') return s2;
  return kTypeSort(kLMax(s1.level, s2.level));
}

/**
 * `Sigma` sort rule (Ch. 24.5 & `Kernel.lean` `sortOfSigma`).
 */
export function sortOfSigma(s1: KSort, s2: KSort): KSort {
  if (s1.kind === 'Prop' && s2.kind === 'Prop') return K_PROP;
  if (s1.kind === 'Prop') return s2;
  if (s2.kind === 'Prop') return s1;
  return kTypeSort(kLMax(s1.level, s2.level));
}

/** `|Prop| = 0`, `|Type l| = l` (Ch. 24.5). */
export function sortLevel(s: KSort): KLevel {
  return s.kind === 'Prop' ? K_LZERO : s.level;
}

export function substSort(s: KSort, env: ReadonlyMap<string, KLevel>): KSort {
  return s.kind === 'Prop' ? s : kTypeSort(substLevel(s.level, env));
}

export function sortsStructurallyEqual(a: KSort, b: KSort): boolean {
  if (a.kind !== b.kind) return false;
  return a.kind === 'Prop' ? true : levelsStructurallyEqual(a.level, (b as KTypeSort).level);
}

export function formatKSort(s: KSort): string {
  return s.kind === 'Prop' ? 'Prop' : `Type<${formatKLevel(s.level)}>`;
}

// ============================================================================
// Smart Constructors
// ============================================================================

export const kVar = (index: number, span?: SourceSpan): KVar => ({
  kind: 'Var',
  index,
  span,
});

export const kSort = (sort: KSort, span?: SourceSpan): KSortTerm => ({
  kind: 'Sort',
  sort,
  span,
});

export const kProp = (span?: SourceSpan): KSortTerm => kSort(K_PROP, span);

export const kType = (level: KLevel = K_LZERO, span?: SourceSpan): KSortTerm =>
  kSort(kTypeSort(level), span);

export const kPi = (
  domain: KTerm,
  codomain: KTerm,
  paramName?: string,
  span?: SourceSpan,
): KPi => ({
  kind: 'Pi',
  paramName,
  domain,
  codomain,
  span,
});

/** Non-dependent function type `A -> B` (automatically shifts `B` by +1 under the binder). */
export const kArrow = (domain: KTerm, codomain: KTerm, span?: SourceSpan): KPi =>
  kPi(domain, shiftTerm(1, codomain), '_', span);

export const kLam = (
  domain: KTerm,
  body: KTerm,
  paramName?: string,
  span?: SourceSpan,
): KLam => ({
  kind: 'Lam',
  paramName,
  domain,
  body,
  span,
});

export const kApp = (fn: KTerm, arg: KTerm, span?: SourceSpan): KApp => ({
  kind: 'App',
  fn,
  arg,
  span,
});

export const kApps = (fn: KTerm, ...args: KTerm[]): KTerm =>
  args.reduce<KTerm>((acc, arg) => kApp(acc, arg), fn);

export const kLet = (
  type: KTerm,
  value: KTerm,
  body: KTerm,
  name?: string,
  span?: SourceSpan,
): KLet => ({
  kind: 'Let',
  name,
  type,
  value,
  body,
  span,
});

export const kSigma = (
  firstType: KTerm,
  secondType: KTerm,
  paramName?: string,
  span?: SourceSpan,
): KSigma => ({
  kind: 'Sigma',
  paramName,
  firstType,
  secondType,
  span,
});

/** Non-dependent pair type `A × B` (automatically shifts `B` by +1 under the binder). */
export const kProd = (firstType: KTerm, secondType: KTerm, span?: SourceSpan): KSigma =>
  kSigma(firstType, shiftTerm(1, secondType), '_', span);

export const kPair = (
  sigmaType: KTerm,
  first: KTerm,
  second: KTerm,
  span?: SourceSpan,
): KPair => ({
  kind: 'Pair',
  sigmaType,
  first,
  second,
  span,
});

export const kFst = (pair: KTerm, span?: SourceSpan): KFst => ({
  kind: 'Fst',
  pair,
  span,
});

export const kSnd = (pair: KTerm, span?: SourceSpan): KSnd => ({
  kind: 'Snd',
  pair,
  span,
});

export const kUnit = (span?: SourceSpan): KUnit => ({ kind: 'Unit', span });

export const kStar = (span?: SourceSpan): KStar => ({ kind: 'Star', span });

export const kConst = (
  name: string,
  levels: readonly KLevel[] = [],
  span?: SourceSpan,
): KConst => ({
  kind: 'Const',
  name,
  levels,
  span,
});

export const kInd = (
  name: string,
  levels: readonly KLevel[] = [],
  span?: SourceSpan,
): KInd => ({
  kind: 'Ind',
  name,
  levels,
  span,
});

export const kCon = (
  indName: string,
  conName: string,
  levels: readonly KLevel[] = [],
  span?: SourceSpan,
): KCon => ({
  kind: 'Con',
  indName,
  conName,
  levels,
  span,
});

export const kElim = (
  blockName: string,
  motiveSort: KSort,
  levels: readonly KLevel[] = [],
  memberIndex = 0,
  span?: SourceSpan,
): KElim => ({
  kind: 'Elim',
  blockName,
  memberIndex,
  levels,
  motiveSort,
  span,
});

export const kExprType = (inner: KTerm, span?: SourceSpan): KExprType => ({
  kind: 'ExprType',
  inner,
  span,
});

export const kQuote = (body: KTerm, span?: SourceSpan): KQuote => ({
  kind: 'Quote',
  body,
  span,
});

export const kSplice = (expr: KTerm, span?: SourceSpan): KSplice => ({
  kind: 'Splice',
  expr,
  span,
});

export const EMPTY_KCTX: KCtx = [];

export function extendAssum(ctx: KCtx, type: KTerm, name?: string): KCtx {
  return [{ kind: 'Assum', name, type }, ...ctx];
}

export function extendDef(ctx: KCtx, type: KTerm, value: KTerm, name?: string): KCtx {
  return [{ kind: 'Def', name, type, value }, ...ctx];
}

/**
 * Returns the type of variable `index` shifted into `ctx` (`Kernel.lean` `lookup`).
 */
export function lookupCtxType(ctx: KCtx, index: number): KTerm | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= ctx.length) return undefined;
  return shiftTerm(index + 1, ctx[index].type);
}

/**
 * Returns the local definition body of variable `index` shifted into `ctx`, if `index` is a `Def`.
 */
export function lookupCtxDef(ctx: KCtx, index: number): KTerm | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= ctx.length) return undefined;
  const entry = ctx[index];
  if (entry.kind !== 'Def') return undefined;
  return shiftTerm(index + 1, entry.value);
}

export function createEmptyKernelEnv(): KernelEnv {
  return {
    constants: new Map(),
    inductives: new Map(),
    familyToBlock: new Map(),
    conToBlock: new Map(),
  };
}

// ============================================================================
// De Bruijn Renaming, Shifting, and Capture-Avoiding Substitution
// ============================================================================

/** Lift a renaming under a binder (`Kernel.lean` `upr`). */
export function upr(r: (n: number) => number): (n: number) => number {
  return (n: number) => (n === 0 ? 0 : r(n - 1) + 1);
}

/**
 * Transform only the `Splice` expressions belonging to the outermost `Quote` (at `quoteDepth === 1`).
 */
export function mapQuoteSplices(
  term: KTerm,
  onSplice: (expr: KTerm) => KTerm,
  quoteDepth = 1,
): KTerm {
  switch (term.kind) {
    case 'Var':
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return term;
    case 'Splice':
      if (quoteDepth === 1) {
        return { ...term, expr: onSplice(term.expr) };
      }
      return { ...term, expr: mapQuoteSplices(term.expr, onSplice, quoteDepth - 1) };
    case 'Quote':
      return { ...term, body: mapQuoteSplices(term.body, onSplice, quoteDepth + 1) };
    case 'Pi':
      return {
        ...term,
        domain: mapQuoteSplices(term.domain, onSplice, quoteDepth),
        codomain: mapQuoteSplices(term.codomain, onSplice, quoteDepth),
      };
    case 'Lam':
      return {
        ...term,
        domain: mapQuoteSplices(term.domain, onSplice, quoteDepth),
        body: mapQuoteSplices(term.body, onSplice, quoteDepth),
      };
    case 'App':
      return {
        ...term,
        fn: mapQuoteSplices(term.fn, onSplice, quoteDepth),
        arg: mapQuoteSplices(term.arg, onSplice, quoteDepth),
      };
    case 'Let':
      return {
        ...term,
        type: mapQuoteSplices(term.type, onSplice, quoteDepth),
        value: mapQuoteSplices(term.value, onSplice, quoteDepth),
        body: mapQuoteSplices(term.body, onSplice, quoteDepth),
      };
    case 'Sigma':
      return {
        ...term,
        firstType: mapQuoteSplices(term.firstType, onSplice, quoteDepth),
        secondType: mapQuoteSplices(term.secondType, onSplice, quoteDepth),
      };
    case 'Pair':
      return {
        ...term,
        sigmaType: mapQuoteSplices(term.sigmaType, onSplice, quoteDepth),
        first: mapQuoteSplices(term.first, onSplice, quoteDepth),
        second: mapQuoteSplices(term.second, onSplice, quoteDepth),
      };
    case 'Fst':
      return { ...term, pair: mapQuoteSplices(term.pair, onSplice, quoteDepth) };
    case 'Snd':
      return { ...term, pair: mapQuoteSplices(term.pair, onSplice, quoteDepth) };
    case 'ExprType':
      return { ...term, inner: mapQuoteSplices(term.inner, onSplice, quoteDepth) };
  }
}

/** Rename free de Bruijn variables (`Kernel.lean` `rename`). */
export function renameTerm(r: (n: number) => number, t: KTerm): KTerm {
  switch (t.kind) {
    case 'Var':
      return { ...t, index: r(t.index) };
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return t;
    case 'Pi':
      return {
        ...t,
        domain: renameTerm(r, t.domain),
        codomain: renameTerm(upr(r), t.codomain),
      };
    case 'Lam':
      return {
        ...t,
        domain: renameTerm(r, t.domain),
        body: renameTerm(upr(r), t.body),
      };
    case 'App':
      return {
        ...t,
        fn: renameTerm(r, t.fn),
        arg: renameTerm(r, t.arg),
      };
    case 'Let':
      return {
        ...t,
        type: renameTerm(r, t.type),
        value: renameTerm(r, t.value),
        body: renameTerm(upr(r), t.body),
      };
    case 'Sigma':
      return {
        ...t,
        firstType: renameTerm(r, t.firstType),
        secondType: renameTerm(upr(r), t.secondType),
      };
    case 'Pair':
      return {
        ...t,
        sigmaType: renameTerm(r, t.sigmaType),
        first: renameTerm(r, t.first),
        second: renameTerm(r, t.second),
      };
    case 'Fst':
      return { ...t, pair: renameTerm(r, t.pair) };
    case 'Snd':
      return { ...t, pair: renameTerm(r, t.pair) };
    case 'ExprType':
      return { ...t, inner: renameTerm(r, t.inner) };
    case 'Quote':
      return { ...t, body: mapQuoteSplices(t.body, (e) => renameTerm(r, e)) };
    case 'Splice':
      return { ...t, expr: renameTerm(r, t.expr) };
  }
}

/** Shift free de Bruijn indices `>= cutoff` by `delta`. */
export function shiftTerm(delta: number, t: KTerm, cutoff = 0): KTerm {
  if (delta === 0) return t;
  return renameTerm((n) => (n >= cutoff ? n + delta : n), t);
}

/** Lift a substitution under a binder (`Kernel.lean` `up`). */
export function upSubst(s: (n: number) => KTerm): (n: number) => KTerm {
  return (n: number) => (n === 0 ? kVar(0) : shiftTerm(1, s(n - 1)));
}

/** Capture-avoiding simultaneous substitution (`Kernel.lean` `subst`, [KERN-SUB-001]). */
export function substTerm(s: (n: number) => KTerm, t: KTerm): KTerm {
  switch (t.kind) {
    case 'Var':
      return s(t.index);
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return t;
    case 'Pi':
      return {
        ...t,
        domain: substTerm(s, t.domain),
        codomain: substTerm(upSubst(s), t.codomain),
      };
    case 'Lam':
      return {
        ...t,
        domain: substTerm(s, t.domain),
        body: substTerm(upSubst(s), t.body),
      };
    case 'App':
      return {
        ...t,
        fn: substTerm(s, t.fn),
        arg: substTerm(s, t.arg),
      };
    case 'Let':
      return {
        ...t,
        type: substTerm(s, t.type),
        value: substTerm(s, t.value),
        body: substTerm(upSubst(s), t.body),
      };
    case 'Sigma':
      return {
        ...t,
        firstType: substTerm(s, t.firstType),
        secondType: substTerm(upSubst(s), t.secondType),
      };
    case 'Pair':
      return {
        ...t,
        sigmaType: substTerm(s, t.sigmaType),
        first: substTerm(s, t.first),
        second: substTerm(s, t.second),
      };
    case 'Fst':
      return { ...t, pair: substTerm(s, t.pair) };
    case 'Snd':
      return { ...t, pair: substTerm(s, t.pair) };
    case 'ExprType':
      return { ...t, inner: substTerm(s, t.inner) };
    case 'Quote':
      return { ...t, body: mapQuoteSplices(t.body, (e) => substTerm(s, e)) };
    case 'Splice':
      return { ...t, expr: substTerm(s, t.expr) };
  }
}

/** Instantiate de Bruijn variable 0 in `body` with `u`, decrementing higher indices (`Kernel.lean` `inst`). */
export function instTerm(u: KTerm, body: KTerm): KTerm {
  return substTerm((n) => (n === 0 ? u : kVar(n - 1)), body);
}

/**
 * Instantiate the top `args.length` de Bruijn binders (`args[0]` = outermost, `args[k-1]` = index 0)
 * simultaneously into `body`.
 */
export function instMany(args: readonly KTerm[], body: KTerm): KTerm {
  const k = args.length;
  if (k === 0) return body;
  return substTerm((n) => (n < k ? args[k - 1 - n] : kVar(n - k)), body);
}

/** Substitute universe level parameters throughout a kernel term. */
export function substTermLevels(t: KTerm, env: ReadonlyMap<string, KLevel>): KTerm {
  if (env.size === 0) return t;
  switch (t.kind) {
    case 'Var':
    case 'Unit':
    case 'Star':
      return t;
    case 'Sort':
      return { ...t, sort: substSort(t.sort, env) };
    case 'Const':
      return { ...t, levels: t.levels.map((l) => substLevel(l, env)) };
    case 'Ind':
      return { ...t, levels: t.levels.map((l) => substLevel(l, env)) };
    case 'Con':
      return { ...t, levels: t.levels.map((l) => substLevel(l, env)) };
    case 'Elim':
      return {
        ...t,
        levels: t.levels.map((l) => substLevel(l, env)),
        motiveSort: substSort(t.motiveSort, env),
      };
    case 'Pi':
      return {
        ...t,
        domain: substTermLevels(t.domain, env),
        codomain: substTermLevels(t.codomain, env),
      };
    case 'Lam':
      return {
        ...t,
        domain: substTermLevels(t.domain, env),
        body: substTermLevels(t.body, env),
      };
    case 'App':
      return {
        ...t,
        fn: substTermLevels(t.fn, env),
        arg: substTermLevels(t.arg, env),
      };
    case 'Let':
      return {
        ...t,
        type: substTermLevels(t.type, env),
        value: substTermLevels(t.value, env),
        body: substTermLevels(t.body, env),
      };
    case 'Sigma':
      return {
        ...t,
        firstType: substTermLevels(t.firstType, env),
        secondType: substTermLevels(t.secondType, env),
      };
    case 'Pair':
      return {
        ...t,
        sigmaType: substTermLevels(t.sigmaType, env),
        first: substTermLevels(t.first, env),
        second: substTermLevels(t.second, env),
      };
    case 'Fst':
      return { ...t, pair: substTermLevels(t.pair, env) };
    case 'Snd':
      return { ...t, pair: substTermLevels(t.pair, env) };
    case 'ExprType':
      return { ...t, inner: substTermLevels(t.inner, env) };
    case 'Quote':
      return { ...t, body: substTermLevels(t.body, env) };
    case 'Splice':
      return { ...t, expr: substTermLevels(t.expr, env) };
  }
}

/** Check whether free de Bruijn variable `target` occurs in `t`. */
export function hasFreeVar(t: KTerm, target: number): boolean {
  switch (t.kind) {
    case 'Var':
      return t.index === target;
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Ind':
    case 'Con':
    case 'Elim':
      return false;
    case 'Pi':
      return hasFreeVar(t.domain, target) || hasFreeVar(t.codomain, target + 1);
    case 'Lam':
      return hasFreeVar(t.domain, target) || hasFreeVar(t.body, target + 1);
    case 'App':
      return hasFreeVar(t.fn, target) || hasFreeVar(t.arg, target);
    case 'Let':
      return (
        hasFreeVar(t.type, target) ||
        hasFreeVar(t.value, target) ||
        hasFreeVar(t.body, target + 1)
      );
    case 'Sigma':
      return hasFreeVar(t.firstType, target) || hasFreeVar(t.secondType, target + 1);
    case 'Pair':
      return (
        hasFreeVar(t.sigmaType, target) ||
        hasFreeVar(t.first, target) ||
        hasFreeVar(t.second, target)
      );
    case 'Fst':
      return hasFreeVar(t.pair, target);
    case 'Snd':
      return hasFreeVar(t.pair, target);
    case 'ExprType':
      return hasFreeVar(t.inner, target);
    case 'Quote': {
      let found = false;
      mapQuoteSplices(t.body, (e) => {
        if (hasFreeVar(e, target)) found = true;
        return e;
      });
      return found;
    }
    case 'Splice':
      return hasFreeVar(t.expr, target);
  }
}

/** Collect all inductive family names (`KInd.name`) occurring anywhere in `t`. */
export function collectIndNames(t: KTerm, acc: Set<string> = new Set()): Set<string> {
  switch (t.kind) {
    case 'Var':
    case 'Sort':
    case 'Unit':
    case 'Star':
    case 'Const':
    case 'Elim':
      return acc;
    case 'Ind':
      acc.add(t.name);
      return acc;
    case 'Con':
      acc.add(t.indName);
      return acc;
    case 'Pi':
      collectIndNames(t.domain, acc);
      collectIndNames(t.codomain, acc);
      return acc;
    case 'Lam':
      collectIndNames(t.domain, acc);
      collectIndNames(t.body, acc);
      return acc;
    case 'App':
      collectIndNames(t.fn, acc);
      collectIndNames(t.arg, acc);
      return acc;
    case 'Let':
      collectIndNames(t.type, acc);
      collectIndNames(t.value, acc);
      collectIndNames(t.body, acc);
      return acc;
    case 'Sigma':
      collectIndNames(t.firstType, acc);
      collectIndNames(t.secondType, acc);
      return acc;
    case 'Pair':
      collectIndNames(t.sigmaType, acc);
      collectIndNames(t.first, acc);
      collectIndNames(t.second, acc);
      return acc;
    case 'Fst':
    case 'Snd':
      return collectIndNames(t.pair, acc);
    case 'ExprType':
      return collectIndNames(t.inner, acc);
    case 'Quote':
      return collectIndNames(t.body, acc);
    case 'Splice':
      return collectIndNames(t.expr, acc);
  }
}

/** Unwind left-nested `App` spine into `{ head, args }` (args left-to-right). */
export function unwindApp(t: KTerm): { readonly head: KTerm; readonly args: readonly KTerm[] } {
  const args: KTerm[] = [];
  let cur = t;
  while (cur.kind === 'App') {
    args.push(cur.arg);
    cur = cur.fn;
  }
  args.reverse();
  return { head: cur, args };
}

/** Wrap a body in a telescope of `Pi` binders (outermost first). */
export function wrapPiTelescope(binders: readonly KParamBinder[], body: KTerm): KTerm {
  let acc = body;
  for (let i = binders.length - 1; i >= 0; i--) {
    acc = kPi(binders[i].type, acc, binders[i].name);
  }
  return acc;
}

/** Wrap a body in a telescope of `Lam` binders (outermost first). */
export function wrapLamTelescope(binders: readonly KParamBinder[], body: KTerm): KTerm {
  let acc = body;
  for (let i = binders.length - 1; i >= 0; i--) {
    acc = kLam(binders[i].type, acc, binders[i].name);
  }
  return acc;
}

/** Structural α-equality (ignores binder name hints and source spans). */
export function alphaEqual(a: KTerm, b: KTerm): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'Var':
      return a.index === (b as KVar).index;
    case 'Sort':
      return sortsStructurallyEqual(a.sort, (b as KSortTerm).sort);
    case 'Unit':
    case 'Star':
      return true;
    case 'Const': {
      const cb = b as KConst;
      if (a.name !== cb.name || a.levels.length !== cb.levels.length) return false;
      return a.levels.every((l, i) => levelsStructurallyEqual(l, cb.levels[i]));
    }
    case 'Ind': {
      const ib = b as KInd;
      if (a.name !== ib.name || a.levels.length !== ib.levels.length) return false;
      return a.levels.every((l, i) => levelsStructurallyEqual(l, ib.levels[i]));
    }
    case 'Con': {
      const cb = b as KCon;
      if (
        a.indName !== cb.indName ||
        a.conName !== cb.conName ||
        a.levels.length !== cb.levels.length
      ) {
        return false;
      }
      return a.levels.every((l, i) => levelsStructurallyEqual(l, cb.levels[i]));
    }
    case 'Elim': {
      const eb = b as KElim;
      if (
        a.blockName !== eb.blockName ||
        a.memberIndex !== eb.memberIndex ||
        a.levels.length !== eb.levels.length ||
        !sortsStructurallyEqual(a.motiveSort, eb.motiveSort)
      ) {
        return false;
      }
      return a.levels.every((l, i) => levelsStructurallyEqual(l, eb.levels[i]));
    }
    case 'Pi': {
      const pb = b as KPi;
      return alphaEqual(a.domain, pb.domain) && alphaEqual(a.codomain, pb.codomain);
    }
    case 'Lam': {
      const lb = b as KLam;
      return alphaEqual(a.domain, lb.domain) && alphaEqual(a.body, lb.body);
    }
    case 'App': {
      const ab = b as KApp;
      return alphaEqual(a.fn, ab.fn) && alphaEqual(a.arg, ab.arg);
    }
    case 'Let': {
      const lb = b as KLet;
      return (
        alphaEqual(a.type, lb.type) &&
        alphaEqual(a.value, lb.value) &&
        alphaEqual(a.body, lb.body)
      );
    }
    case 'Sigma': {
      const sb = b as KSigma;
      return alphaEqual(a.firstType, sb.firstType) && alphaEqual(a.secondType, sb.secondType);
    }
    case 'Pair': {
      const pb = b as KPair;
      return (
        alphaEqual(a.sigmaType, pb.sigmaType) &&
        alphaEqual(a.first, pb.first) &&
        alphaEqual(a.second, pb.second)
      );
    }
    case 'Fst':
      return alphaEqual(a.pair, (b as KFst).pair);
    case 'Snd':
      return alphaEqual(a.pair, (b as KSnd).pair);
    case 'ExprType':
      return alphaEqual(a.inner, (b as KExprType).inner);
    case 'Quote':
      return alphaEqual(a.body, (b as KQuote).body);
    case 'Splice':
      return alphaEqual(a.expr, (b as KSplice).expr);
  }
}

/** Human-readable pretty-printer for diagnostics. */
export function formatKTerm(t: KTerm): string {
  switch (t.kind) {
    case 'Var':
      return `#${t.index}`;
    case 'Sort':
      return formatKSort(t.sort);
    case 'Unit':
      return 'Unit';
    case 'Star':
      return '★';
    case 'Const':
      return t.levels.length === 0
        ? t.name
        : `${t.name}<${t.levels.map(formatKLevel).join(', ')}>`;
    case 'Ind':
      return t.levels.length === 0
        ? t.name
        : `${t.name}<${t.levels.map(formatKLevel).join(', ')}>`;
    case 'Con':
      return t.levels.length === 0
        ? `${t.indName}.${t.conName}`
        : `${t.indName}.${t.conName}<${t.levels.map(formatKLevel).join(', ')}>`;
    case 'Elim': {
      const lvls = t.levels.length === 0 ? '' : `<${t.levels.map(formatKLevel).join(', ')}>`;
      return `elim_${t.blockName}[${t.memberIndex}]${lvls}@${formatKSort(t.motiveSort)}`;
    }
    case 'Pi':
      return `(Π ${t.paramName ?? '_'}:${formatKTerm(t.domain)}. ${formatKTerm(t.codomain)})`;
    case 'Lam':
      return `(λ ${t.paramName ?? '_'}:${formatKTerm(t.domain)}. ${formatKTerm(t.body)})`;
    case 'App':
      return `(${formatKTerm(t.fn)} ${formatKTerm(t.arg)})`;
    case 'Let':
      return `(let ${t.name ?? '_'}:${formatKTerm(t.type)} := ${formatKTerm(t.value)} in ${formatKTerm(t.body)})`;
    case 'Sigma':
      return `(Σ ${t.paramName ?? '_'}:${formatKTerm(t.firstType)}. ${formatKTerm(t.secondType)})`;
    case 'Pair':
      return `(${formatKTerm(t.first)}, ${formatKTerm(t.second)})`;
    case 'Fst':
      return `(π1 ${formatKTerm(t.pair)})`;
    case 'Snd':
      return `(π2 ${formatKTerm(t.pair)})`;
    case 'ExprType':
      return `Expr<${formatKTerm(t.inner)}>`;
    case 'Quote':
      return `quote { ${formatKTerm(t.body)} }`;
    case 'Splice':
      return `splice { ${formatKTerm(t.expr)} }`;
  }
}
