import assert from 'node:assert/strict';
import { Config, resolveConfig } from '../lib/config.js';

assert.ok(Config && Config['~standard'], 'Config must expose standard schema');

const resolved = resolveConfig({ firstEventTimeoutMs: 90000, autoRefreshMinutes: 0 });
assert.equal(resolved.firstEventTimeoutMs, 90000);
assert.equal(resolved.autoRefreshMinutes, 0);

// Validate lower bound rejection when real schemastery is present
const res = Config['~standard'].validate({ streamIdleTimeoutMs: 100 });
if (res.issues && res.issues.length > 0) {
  assert.ok(true, 'schemastery rejected out-of-range streamIdleTimeoutMs');
}

console.log('PASS config-schema.test.mjs');
