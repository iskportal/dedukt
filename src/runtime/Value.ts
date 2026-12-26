import type { ContextDecl, Expr } from '../ast/index.ts';
import type { Atomic, Channel, Mutex, Task, TaskScope } from '../concurrency/index.ts';
import type { EnvBinding } from './EnvBinding.ts';
import type { Env } from './Env.ts';

// ============================================================================
// Runtime Values, Store Cells & Completions (Ch. 29.1 & Ch. 32)
// ============================================================================

export type Value =
  | { readonly kind: 'IntVal'; readonly value: bigint }
  | { readonly kind: 'ExactVal'; readonly num: bigint; readonly den: bigint }
  | { readonly kind: 'FloatVal'; readonly value: number }
  | { readonly kind: 'BoolVal'; readonly value: boolean }
  | { readonly kind: 'CharVal'; readonly scalar: number }
  | { readonly kind: 'StringVal'; readonly value: string }
  | { readonly kind: 'UnitVal' }
  | { readonly kind: 'TupleVal'; readonly elements: readonly Value[] }
  | { readonly kind: 'ListVal'; readonly elements: readonly Value[] }
  | {
      readonly kind: 'ClosVal';
      readonly params: readonly { readonly name: string | null; readonly symKey: string | null }[];
      readonly body: Expr;
      readonly env: Env;
    }
  | {
      readonly kind: 'CtxVal';
      readonly symKey: string;
      readonly name: string;
      readonly fields: ReadonlyMap<string, EnvBinding>;
    }
  | {
      readonly kind: 'CtorVal';
      readonly decl: ContextDecl;
      readonly symKey: string;
      readonly abstractFields: readonly string[];
      readonly env: Env;
    }
  | {
      readonly kind: 'BuiltinFnVal';
      readonly name: string;
      readonly impl: (args: readonly Value[]) => Value;
    }
  | {
      readonly kind: 'ExprVal';
      readonly node: Expr;
    }
  | {
      readonly kind: 'ErrorVal';
      readonly errorType: string;
      readonly message: string;
      readonly suppressed: readonly Value[];
    }
  | {
      readonly kind: 'OptionVal';
      readonly isSome: boolean;
      readonly value: Value | null;
    }
  | {
      readonly kind: 'TaskScopeVal';
      readonly scope: TaskScope;
    }
  | {
      readonly kind: 'TaskVal';
      readonly task: Task<Value>;
    }
  | {
      readonly kind: 'AtomicVal';
      readonly atomic: Atomic<Value>;
    }
  | {
      readonly kind: 'MutexVal';
      readonly mutex: Mutex<Value>;
    }
  | {
      readonly kind: 'ChannelVal';
      readonly channel: Channel<Value>;
    }
  | {
      readonly kind: 'BoundMethodVal';
      readonly receiver: Value;
      readonly method: string;
    };
