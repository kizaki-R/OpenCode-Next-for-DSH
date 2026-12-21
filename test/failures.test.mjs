import assert from 'node:assert/strict';
import { toFailure } from '../lib/failures.js';

const err = toFailure(new Error('Upstream timeout'), {
  code: 'TIMEOUT',
  status: 504,
  reason: 'timeout',
  hint: '請稍後重試'
});

assert.equal(err.code, 'TIMEOUT');
assert.equal(err.failure.code, 'TIMEOUT');
assert.equal(err.status, 504);
assert.equal(err.failure.status, 504);
assert.equal(err.reason, 'timeout');
assert.ok(err.message.includes('請稍後重試'));
assert.equal(err.failure.message, err.message);

console.log('PASS failures.test.mjs');
