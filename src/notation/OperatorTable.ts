import type { OperatorSpec } from './OperatorSpec.ts';

export class OperatorTable {
  private readonly prefixOps = new Map<string, OperatorSpec>();
  private readonly infixOps = new Map<string, OperatorSpec>();
  readonly hash: string;

  constructor(specs: readonly OperatorSpec[]) {
    for (const spec of specs) {
      if (spec.fixity === 'Prefix') {
        this.prefixOps.set(spec.symbol, spec);
      } else {
        this.infixOps.set(spec.symbol, spec);
      }
    }
    this.hash = specs
      .map((s) => `${s.fixity}:${s.precedence}:${s.symbol}:${s.canonicalName}`)
      .sort()
      .join(';');
  }

  getPrefix(symbol: string): OperatorSpec | undefined {
    return this.prefixOps.get(symbol);
  }

  getInfix(symbol: string): OperatorSpec | undefined {
    return this.infixOps.get(symbol);
  }

  extend(extra: readonly OperatorSpec[]): OperatorTable {
    return new OperatorTable([
      ...this.prefixOps.values(),
      ...this.infixOps.values(),
      ...extra,
    ]);
  }
}
