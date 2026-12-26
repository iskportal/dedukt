import { ConcurrencyError } from './ConcurrencyError.ts';

/** `[CONC-TASK-002]`: Raised when `spawn` is invoked on a `TaskScope` that has exited. */
export class ScopeClosedError extends ConcurrencyError {
  constructor(message = 'Cannot spawn task on a closed TaskScope') {
    super('ScopeClosedError', message);
  }
}
