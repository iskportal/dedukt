import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative, resolve, sep } from 'node:path';
import { DeduktDiagnosticError } from '../diagnostics/index.ts';
import { PKG_SPAN } from './PkgTypes.ts';

/**
 * Computes the canonical SHA-256 `tree_hash` of a package directory (`[PKG-012]`):
 * - Excludes `.git/`
 * - Rejects symlinks (`E8004`), path-traversal escapes (`E8004`), and `.gitmodules` submodules (`E8004`)
 * - Sorts POSIX relative paths lexicographically
 * - Normalizes CRLF -> LF for `.dk` and `dedukt.deps`/`dedukt.lock` text files for cross-platform determinism
 */
export function computeCanonicalTreeHash(dirPath: string): string {
  const root = resolve(dirPath);
  const files: { relPosix: string; absPath: string }[] = [];

  const walk = (cur: string): void => {
    const entries = readdirSync(cur, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const ent of entries) {
      if (ent.name === '.git') continue;
      if (ent.name === '.gitmodules') {
        throw new DeduktDiagnosticError(
          'E8004',
          { ...PKG_SPAN, file: join(cur, ent.name) },
          `[PKG-045] Git submodules (.gitmodules) are prohibited in DeduKt packages`,
        );
      }
      const full = join(cur, ent.name);
      const st = lstatSync(full);
      if (st.isSymbolicLink()) {
        throw new DeduktDiagnosticError(
          'E8004',
          { ...PKG_SPAN, file: full },
          `[PKG-012] symlinks are prohibited inside DeduKt packages ('${ent.name}')`,
        );
      }
      const rel = relative(root, full);
      if (rel.startsWith('..') || rel.includes(`..${sep}`)) {
        throw new DeduktDiagnosticError(
          'E8004',
          { ...PKG_SPAN, file: full },
          `[PKG-012] path traversal escaping package root: '${rel}'`,
        );
      }
      if (st.isDirectory()) {
        walk(full);
      } else if (st.isFile()) {
        const relPosix = rel.split(sep).join(posix.sep);
        files.push({ relPosix, absPath: full });
      }
    }
  };

  walk(root);
  files.sort((a, b) => (a.relPosix < b.relPosix ? -1 : a.relPosix > b.relPosix ? 1 : 0));

  const hash = createHash('sha256');
  for (const f of files) {
    let content = readFileSync(f.absPath);
    if (f.relPosix.endsWith('.dk') || f.relPosix === 'dedukt.deps' || f.relPosix === 'dedukt.lock') {
      const normalized = content.toString('utf8').replace(/\r\n/g, '\n');
      content = Buffer.from(normalized, 'utf8');
    }
    hash.update(f.relPosix, 'utf8');
    hash.update('\0');
    hash.update(String(content.length), 'utf8');
    hash.update('\0');
    hash.update(content);
    hash.update('\n');
  }
  return `sha256:${hash.digest('hex')}`;
}
