import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ContextWindowStore, MAX_CONTEXT_WINDOW, MIN_CONTEXT_WINDOW } from '../lib/context-window.js';
import { toGoPickerDescriptor } from '../lib/go/catalog.js';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocn-ctx-'));
const ctxPath = path.join(tmpDir, 'context.json');

try {
  const store = new ContextWindowStore({ path: ctxPath });
  assert.equal(store.getOverride('m1'), null);

  store.set('m1', 65536);
  assert.equal(store.getOverride('m1'), 65536);

  assert.throws(() => store.set('m1', MIN_CONTEXT_WINDOW - 1), RangeError);
  assert.throws(() => store.set('m1', MAX_CONTEXT_WINDOW + 1), RangeError);

  const reloaded = new ContextWindowStore({ path: ctxPath });
  assert.equal(reloaded.getOverride('m1'), 65536);

  const desc = toGoPickerDescriptor('opencode-next', {
    id: 'm1',
    name: 'M1',
    type: 'chat',
    limit: { context: 128000, output: 16384 },
    modalities: { input: ['text'], output: ['text'] }
  }, { contextWindowOverride: reloaded.getOverride('m1') });
  assert.equal(desc.context.contextWindow, 65536);

  assert.equal(reloaded.reset('m1'), true);
  assert.equal(reloaded.getOverride('m1'), null);

  console.log('PASS context-window.test.mjs');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
