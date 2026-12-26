import type { ScanWarning } from './ScanWarning.ts';
import type { Scan } from './Scan.ts';

const blank = (s: string) => s.replace(/[^\r\n]/g, ' ');

/** Detects code-like lines inside ignored text ([SRC-WARN-001], O11). */
function looksLikeCode(raw: string): boolean {
  if (/^\s+.*:=\s*\{/.test(raw)) return true;
  if (/^\s*(sealed|notation|using|axiom|enum|local)\b/.test(raw)) return true;
  if (/^\s+\{\s*$/.test(raw)) return true;
  return false;
}

/** Returns the line without comments/string contents, plus the carried lexical state. */
function strip(line: string, depth: number, multi: boolean): [string, number, boolean] {
  let out = '';
  for (let i = 0; i < line.length; ) {
    const three = line.slice(i, i + 3), two = line.slice(i, i + 2);
    if (multi) { if (three === '"""') { multi = false; i += 3; out += '""'; } else i++; continue; }
    if (depth > 0) {
      if (two === '/*') { depth++; i += 2; } else if (two === '*/') { depth--; i += 2; } else i++;
      continue;
    }
    if (two === '//') break;
    if (two === '/*') { depth = 1; i += 2; continue; }
    if (three === '"""') { multi = true; i += 3; continue; }
    const c = line[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < line.length && line[j] !== c) j += line[j] === '\\' ? 2 : 1;
      out += c + c; i = j + 1; continue;
    }
    out += c; i++;
  }
  return [out, depth, multi];
}

export function scan(src: string): Scan {
  const lines = src.split(/(?<=\n)/);
  const body = (l: string) => l.replace(/\r?\n$/, '');
  const keep = new Array<boolean>(lines.length).fill(false);
  const regions: [number, number][] = [];
  const warnings: ScanWarning[] = [];
  let start = -1, depth = 0, multi = false;
  for (let n = 0; n < lines.length; n++) {
    const raw = body(lines[n]);
    if (start < 0) {
      // Ignored text has no lexical state: quotes and /* in it mean nothing.
      if (!/^[^\s\\]/.test(raw)) {
        if (looksLikeCode(raw)) {
          warnings.push({ code: 'W1001', line: n + 1, message: 'code-like line inside ignored text' });
        }
        continue;
      }
      const [code, d, m] = strip(raw, 0, false);
      const t = code.trimEnd();
      if (!(t === '{' || /:=\s*\{$/.test(t))) {
        if (looksLikeCode(raw)) {
          warnings.push({ code: 'W1001', line: n + 1, message: 'code-like line inside ignored text' });
        }
        continue;
      }
      start = n;
      while (start > 0 && body(lines[start - 1]).startsWith('@')) start--;   // [SRC-REG-004]
      for (let k = start; k <= n; k++) keep[k] = true;
      depth = d; multi = m;
      continue;
    }
    keep[n] = true;
    const inside = depth > 0 || multi;
    const [code, d, m] = strip(raw, depth, multi);
    depth = d; multi = m;
    if (!inside && /^\};?$/.test(code.trimEnd())) { regions.push([start + 1, n + 1]); start = -1; depth = 0; multi = false; }
  }
  return {
    code: lines.map((l, i) => (keep[i] ? l : blank(l))).join(''),
    regions,
    unclosed: start < 0 ? null : start + 1,
    warnings,
  };
}
