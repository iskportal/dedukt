import type { ConcurrencyErrorKind } from './ConcurrencyErrorKind.ts';

/**
 * Base runtime error for Ch. 32 structured concurrency (`Throwable` hierarchy).
 * Supports suppressed exceptions per `[CONC-EXN-002]`.
 */
export class ConcurrencyError extends Error {
  readonly errorKind: ConcurrencyErrorKind;
  private readonly suppressedList: ConcurrencyError[] = [];

  constructor(errorKind: ConcurrencyErrorKind, message: string) {
    super(message);
    this.name = errorKind;
    this.errorKind = errorKind;
  }

  addSuppressed(err: ConcurrencyError): void {
    if (err !== this) {
      this.suppressedList.push(err);
    }
  }

  get suppressed(): readonly ConcurrencyError[] {
    return this.suppressedList;
  }
}
