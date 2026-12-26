import type { Expr, ModuleNode } from '../ast/index.ts';
import type { ResolvedModule } from './ResolvedModule.ts';
import type { ResolveOptions } from './ResolveOptions.ts';
import { CoreResolver } from './CoreResolver.ts';

export function resolveCore(
  mod: ModuleNode,
  options: ResolveOptions = {},
): ResolvedModule {
  const resolver = new CoreResolver(mod, options);
  return resolver.resolve();
}

export function extractDottedPath(expr: Expr): string | null {
  if (expr.kind === 'Ident') return expr.name;
  if (expr.kind === 'MemberAccess') {
    const prefix = extractDottedPath(expr.receiver);
    return prefix ? `${prefix}.${expr.member}` : null;
  }
  return null;
}
