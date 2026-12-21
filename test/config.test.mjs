import assert from 'node:assert/strict';
import { resolveConfig } from '../lib/config.js';
import { BRAND } from '../lib/brand.js';

const defaults = resolveConfig({});
assert.equal(defaults.enabled, true);
assert.equal(defaults.providerId, BRAND.providerId);
assert.equal(defaults.credentialRef, 'OPENCODE_GO_API_KEY');
assert.equal(defaults.firstEventTimeoutMs, 180000);
assert.equal(defaults.streamIdleTimeoutMs, 120000);
assert.equal(defaults.autoRefreshMinutes, 15);
assert.equal(defaults.imagePixelBudget, 640000);
assert.equal(defaults.imageMaxBytes, 2 * 1024 * 1024);

// Ensure free-lane fields are gone
assert.equal('bunTransport' in defaults, false);
assert.equal('anonymousChannel' in defaults, false);
assert.equal('autoDetectModels' in defaults, false);
assert.equal('probeIntervalMs' in defaults, false);

const custom = resolveConfig({
  enabled: false,
  providerId: 'my-go',
  autoRefreshMinutes: 30,
  streamIdleTimeoutMs: 60000
});
assert.equal(custom.enabled, false);
assert.equal(custom.providerId, 'my-go');
assert.equal(custom.autoRefreshMinutes, 30);
assert.equal(custom.streamIdleTimeoutMs, 60000);

console.log('PASS config.test.mjs');
