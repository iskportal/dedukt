import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TESTS_DIR = resolve(ROOT, 'tests');

const SUITES = [
  'test.ts',
  'source.test.ts',
  'corpus.test.ts',
  'cli.test.ts',
  'm1.test.ts',
  'm2.test.ts',
  'm3.test.ts',
  'm4.test.ts',
  'm5.test.ts',
  'semantic_corpus.test.ts',
  'm7.test.ts',
  'm8.test.ts',
  'm9.test.ts',
  'm10.test.ts',
  'm11.test.ts',
  'm12.test.ts',
  'm13.test.ts',
  'm14.test.ts',
  'm15.test.ts',
  'm16.test.ts',
  'm17.test.ts',
  'm18.test.ts',
  'm19.test.ts',
  'm20.test.ts',
  'm21.test.ts',
  'm22.test.ts',
  'm23.test.ts',
  'm24.test.ts',
  'm25.test.ts',
  'm26.test.ts',
  'm27.test.ts',
  'm28.test.ts',
  'm29.test.ts',
  'm30.test.ts',
  'm31.test.ts',
  'wiring_fixes.test.ts',
];

let totalPassed = 0;
let totalFailed = 0;
let suiteFailures = 0;

for (const suite of SUITES) {
  const res = spawnSync(
    process.execPath,
    [resolve(ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs'), suite],
    { cwd: TESTS_DIR, encoding: 'utf8' },
  );
  const out = (res.stdout ?? '') + (res.stderr ?? '');
  const m = out.match(/(\d+)\s+passed,\s+(\d+)\s+failed/g);
  const last = m ? m[m.length - 1] : '';
  const pm = last.match(/(\d+)\s+passed,\s+(\d+)\s+failed/);
  const passed = pm ? Number(pm[1]) : 0;
  const failed = pm ? Number(pm[2]) : (res.status === 0 ? 0 : 1);
  totalPassed += passed;
  totalFailed += failed;
  const ok = res.status === 0 && failed === 0;
  if (!ok) suiteFailures++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${suite.padEnd(25)} ${passed} passed, ${failed} failed`);
  if (!ok) {
    console.error(out.split('\n').slice(-15).join('\n'));
  }
}

console.log(`\nTotal: ${totalPassed} passed, ${totalFailed} failed across ${SUITES.length} suites`);
process.exit(suiteFailures > 0 || totalFailed > 0 ? 1 : 0);
