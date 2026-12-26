/**
 * `[CONC-SYNC-001]`: Sequentially consistent, indivisible atomic cell.
 */
export class Atomic<T> {
  private value: T;
  private readonly eq: (a: T, b: T) => boolean;

  constructor(initial: T, eq: (a: T, b: T) => boolean = Object.is) {
    this.value = initial;
    this.eq = eq;
  }

  load(): T {
    return this.value;
  }

  store(value: T): void {
    this.value = value;
  }

  compareAndSet(expected: T, value: T): boolean {
    if (this.eq(this.value, expected)) {
      this.value = value;
      return true;
    }
    return false;
  }
}
