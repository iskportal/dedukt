import type { ResolvedModule } from './index.ts';
import type { TypedModule } from './TypedModule.ts';
import type { TypecheckOptions } from './TypecheckOptions.ts';
import { CoreTypeChecker } from './CoreTypeChecker.ts';

export function typecheckCore(
  resolved: ResolvedModule,
  options: TypecheckOptions = {},
): TypedModule {
  const checker = new CoreTypeChecker(resolved, options);
  return checker.checkModule();
}
