import { ConcurrencyError } from './ConcurrencyError.ts';

/** `[CONC-CAN-001]`: Raised at cooperative cancellation points in a cancelled task. */
export class CancellationError extends ConcurrencyError {
  constructor(message = 'Task was cancelled') {
    super('CancellationError', message);
  }
}
