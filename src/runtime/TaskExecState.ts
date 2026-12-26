import type { Control } from './Control.ts';
import type { Env } from './Env.ts';
import type { Frame } from './Frame.ts';

/** Per-task continuation-stack execution state for cooperative scheduling. */
export interface TaskExecState {
  ctrl: Control;
  env: Env;
  stack: Frame[];
}
