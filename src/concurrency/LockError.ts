import { ConcurrencyError } from './ConcurrencyError.ts';

/** `[CONC-SYNC-002]`: Raised on non-reentrant lock re-acquisition or invalid unlock. */
export class LockError extends ConcurrencyError {
  constructor(message = 'Invalid Mutex lock operation') {
    super('LockError', message);
  }
}
