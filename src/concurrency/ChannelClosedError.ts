import { ConcurrencyError } from './ConcurrencyError.ts';

/** `[CONC-SYNC-003]`: Raised when sending to a closed `Channel`. */
export class ChannelClosedError extends ConcurrencyError {
  constructor(message = 'Cannot send on a closed Channel') {
    super('ChannelClosedError', message);
  }
}
