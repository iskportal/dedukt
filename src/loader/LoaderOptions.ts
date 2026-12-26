import type { ParsedFileEntry } from './ParsedFileEntry.ts';

/** Configuration options for multi-file directory-tree loading (`O13.7`). */
export interface LoaderOptions {
  /** Project root directory (defaults to entry file's directory or nearest package-matching ancestor). */
  readonly rootDir?: string;
  /** Type-checking profile (`'core'`, or `'proof'`). */
  readonly profile?: 'core' | 'proof';
  /** Allow compile-time notation inspection (`op?`/`op??`). */
  readonly allowCompileTimeInspection?: boolean;
  /** Optional external parse cache keyed by canonical absolute file path. */
  readonly cache?: Map<string, ParsedFileEntry>;
  /** Optional in-memory source overlays keyed by absolute/canonical file path (used by LSP unsaved buffers). */
  readonly overlays?: ReadonlyMap<string, string>;
  /** Optional override for bundled standard library root (defaults to `<repo>/stdlib`). */
  readonly stdlibRoot?: string;
  /** Optional read-only map of external package root prefix -> verified local cache dir (`[PKG-030]`). */
  readonly packageRoots?: ReadonlyMap<string, string>;
  /** Optional override for global package cache root when auto-loading `dedukt.lock`. */
  readonly pkgCacheRoot?: string;
}
