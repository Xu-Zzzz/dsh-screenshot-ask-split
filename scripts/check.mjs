import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['index.js', 'client.js', 'tests/run.mjs', 'scripts/check.mjs'];

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const tests = spawnSync(process.execPath, [path.join(root, 'tests/run.mjs')], { stdio: 'inherit' });
process.exit(tests.status ?? 1);
