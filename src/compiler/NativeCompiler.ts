import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ModuleLoader, type LoaderOptions } from '../loader/index.ts';
import type { DkIrProgram } from './DkIr.ts';
import { lowerProjectToIr } from './IrLower.ts';
import { verifyIr } from './IrVerifier.ts';
import { emitC } from './CEmitter.ts';
import { emitHeader } from './HeaderEmitter.ts';
import { emitGpuKernels, type GpuTarget } from './GpuEmitter.ts';

const RUNTIME_C_INCLUDE = resolve(dirname(fileURLToPath(import.meta.url)), '../../runtime/c');

export type NativeArtifactKind = 'bin' | 'shared' | 'static';

export interface NativeBuildOptions extends LoaderOptions {
  readonly kind?: NativeArtifactKind;
  readonly outputPath: string;
  readonly optLevel?: 0 | 2 | 3;
  readonly openmp?: boolean;
  readonly emitHeaderPath?: string;
  readonly gpuTarget?: GpuTarget;
  readonly cc?: string;
}

export interface NativeBuildResult {
  readonly kind: NativeArtifactKind;
  readonly outputPath: string;
  readonly headerPath: string | null;
  readonly ir: DkIrProgram;
  readonly cSource: string;
  readonly headerSource: string | null;
  readonly gpuSource: string | null;
  readonly ccCommand: readonly string[];
}

/**
 * Compiles a DeduKt `.dk` entry file (and its transitive multi-file & stdlib
 * dependencies) into a native binary, shared library (`.so`/`.dylib`), or
 * static archive (`.a`), with optional C header and GPU compute kernels.
 */
export function buildNativeProject(
  entryFile: string,
  options: NativeBuildOptions,
): NativeBuildResult {
  const kind: NativeArtifactKind = options.kind ?? 'bin';
  const loader = new ModuleLoader();
  const project = loader.load(entryFile, options);
  const ir = lowerProjectToIr(project);
  verifyIr(ir);

  const cSource = emitC(ir, { emitMain: kind === 'bin' });
  const headerSource =
    kind === 'shared' || kind === 'static' || options.emitHeaderPath
      ? emitHeader(ir, basename(options.outputPath, '.so').replace(/\..*$/, '') + '_H')
      : null;
  const gpuSource = options.gpuTarget ? emitGpuKernels(ir, options.gpuTarget) : null;

  const outPath = resolve(options.outputPath);
  mkdirSync(dirname(outPath), { recursive: true });

  const workDir = mkdtempSync(join(tmpdir(), 'dedukt-build-'));
  const cFile = join(workDir, 'module.c');
  writeFileSync(cFile, cSource, 'utf8');

  const cc = options.cc ?? 'gcc';
  const optFlag = `-O${options.optLevel ?? 2}`;
  const baseFlags = ['-std=c11', '-pthread', optFlag, `-I${RUNTIME_C_INCLUDE}`];
  if (options.openmp) baseFlags.push('-fopenmp');

  let ccCommand: string[];
  try {
    if (kind === 'bin') {
      ccCommand = [cc, ...baseFlags, cFile, '-o', outPath, '-lm'];
      const res = spawnSync(cc, ccCommand.slice(1), { encoding: 'utf8' });
      if (res.status !== 0) {
        throw new Error(`Native C compilation failed:\n${res.stderr || res.stdout}`);
      }
    } else if (kind === 'shared') {
      ccCommand = [cc, ...baseFlags, '-shared', '-fPIC', cFile, '-o', outPath, '-lm'];
      const res = spawnSync(cc, ccCommand.slice(1), { encoding: 'utf8' });
      if (res.status !== 0) {
        throw new Error(`Native shared library compilation failed:\n${res.stderr || res.stdout}`);
      }
    } else {
      const objFile = join(workDir, 'module.o');
      ccCommand = [cc, ...baseFlags, '-c', '-fPIC', cFile, '-o', objFile];
      const res = spawnSync(cc, ccCommand.slice(1), { encoding: 'utf8' });
      if (res.status !== 0) {
        throw new Error(`Native object compilation failed:\n${res.stderr || res.stdout}`);
      }
      const arRes = spawnSync('ar', ['rcs', outPath, objFile], { encoding: 'utf8' });
      if (arRes.status !== 0) {
        throw new Error(`Static archive creation failed:\n${arRes.stderr || arRes.stdout}`);
      }
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }

  let headerPath: string | null = null;
  if (headerSource !== null) {
    headerPath = options.emitHeaderPath
      ? resolve(options.emitHeaderPath)
      : outPath.replace(/\.(so|dylib|dll|a|lib)$/, '') + '.h';
    mkdirSync(dirname(headerPath), { recursive: true });
    writeFileSync(headerPath, headerSource, 'utf8');
  }

  return {
    kind,
    outputPath: outPath,
    headerPath,
    ir,
    cSource,
    headerSource,
    gpuSource,
    ccCommand,
  };
}
