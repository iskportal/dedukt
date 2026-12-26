import type { Expr } from '../ast/index.ts';
import type { Value } from '../runtime/index.ts';
import type { CheckOptions } from './CheckOptions.ts';
import type { CheckResult } from './CheckResult.ts';
import { DeduktEngine } from './DeduktEngine.ts';
import type { DeduktSession } from './DeduktSession.ts';
import type { InspectInfo } from './InspectInfo.ts';
import type { SessionOptions } from './SessionOptions.ts';
import type { TexRenderOptions } from './TexRenderOptions.ts';
import type { TexRenderResult } from './TexRenderResult.ts';

export type { LineRange } from './LineRange.ts';
export type { EngineDiagnostic } from './EngineDiagnostic.ts';
export type { CheckOptions } from './CheckOptions.ts';
export type { CheckResult } from './CheckResult.ts';
export type { InspectInfo } from './InspectInfo.ts';
export type { SessionOptions } from './SessionOptions.ts';
export type { CellOptions } from './CellOptions.ts';
export type { CellResult } from './CellResult.ts';
export type { TexRenderOptions } from './TexRenderOptions.ts';
export type { TexRenderResult } from './TexRenderResult.ts';
export { LatexFormatter } from './LatexFormatter.ts';
export { DeduktSession } from './DeduktSession.ts';
export { TexRenderer } from './TexRenderer.ts';
export { DeduktEngine } from './DeduktEngine.ts';

const defaultEngine = new DeduktEngine();

export function checkSource(src: string, opts?: CheckOptions): CheckResult {
  return defaultEngine.checkSource(src, opts);
}

export function checkProject(entryFile: string, opts?: CheckOptions): CheckResult {
  return defaultEngine.checkProject(entryFile, opts);
}

export function inspectAt(result: CheckResult, line: number, col: number): InspectInfo | null {
  return defaultEngine.inspectAt(result, line, col);
}

export function createSession(opts?: SessionOptions): DeduktSession {
  return defaultEngine.createSession(opts);
}

export function formatLatex(input: Value | Expr): string {
  return defaultEngine.formatLatex(input);
}

export function renderDkToTex(source: string, opts?: TexRenderOptions): TexRenderResult {
  return defaultEngine.renderDkToTex(source, opts);
}

export function renderFileToTex(filePath: string, opts?: TexRenderOptions): TexRenderResult {
  return defaultEngine.renderFileToTex(filePath, opts);
}
