import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
const GUARDED = [
  'opencode-next.models.json',
  'opencode-next.accounts.json',
  'opencode-next.token.json',
  'opencode-next.picker.json',
  'opencode-next.go-picker.json',
  'opencode-next.context.json',
  'opencode-go.cache.json',
  'opencode-next.go-context.json',
  'opencode-next.usage-ledger.json',
  'opencode-next.subagent-tiers.json',
  'opencode-next.go-settings.json',
  'opencode-next-v2-dev.cache.json',
  'opencode-next-v2-dev.go-picker.json',
  'opencode-next-v2-dev.context.json',
  'opencode-next-v2-dev.usage-ledger.json',
  'opencode-next-v2-dev.subagent-tiers.json',
  'opencode-next-v2-dev.go-settings.json'
];

function snapshot() {
  const state = new Map();
  for (const name of GUARDED) {
    const file = path.join(DSH_HOME, name);
    state.set(name, existsSync(file)
      ? createHash('sha256').update(readFileSync(file)).digest('hex')
      : null);
  }
  return state;
}

const before = snapshot();

function runTest(testFile) {
  console.log(`\n======================================================`);
  console.log(`Running: ${testFile}`);
  console.log(`======================================================`);
  try {
    execFileSync(process.execPath, [path.join(__dirname, testFile)], {
      encoding: 'utf8',
      stdio: 'inherit'
    });
  } catch {
    console.error(`FAIL: ${testFile}`);
    process.exit(1);
  }
}

console.log('Running opencode-next v2.0.0 Test Suite...\n');

const tests = [
  'brand.test.mjs',
  'picker.test.mjs',
  'context-window.test.mjs',
  'config.test.mjs',
  'config-schema.test.mjs',
  'config-layers.test.mjs',
  'failures.test.mjs',
  'content.test.mjs',
  'stream-chunks.test.mjs',
  'go-credentials.test.mjs',
  'go-client.test.mjs',
  'go-service-race.test.mjs',
  'go-inference.test.mjs',
  'usage-ledger.test.mjs',
  'subagent-tiers.test.mjs',
  'web-api-v2.test.mjs',
  'go-ui-v2.test.mjs',
  'package.test.mjs'
];

for (const t of tests) {
  runTest(t);
}

const after = snapshot();
const touched = GUARDED.filter((name) => before.get(name) !== after.get(name));
if (touched.length > 0) {
  console.error('\nFAIL: the test suite modified real user data:');
  for (const name of touched) {
    const was = before.get(name) === null ? 'absent' : 'present';
    const now = after.get(name) === null ? 'absent' : 'present';
    console.error(`   - ${path.join(DSH_HOME, name)} (${was} -> ${now})`);
  }
  process.exit(1);
}
console.log(`\nOK: none of the ${GUARDED.length} user data files were modified by the suite`);
console.log('\nALL v2.0.0 TESTS PASSED SUCCESSFULLY!\n');
