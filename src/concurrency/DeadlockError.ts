import { ConcurrencyError } from './ConcurrencyError.ts';

/** Raised by the deterministic scheduler when all remaining tasks are blocked. */
export class DeadlockError extends ConcurrencyError {
  constructor(message = 'All remaining tasks are blocked (deadlock)') {
    super('DeadlockError', message);
  }
}
