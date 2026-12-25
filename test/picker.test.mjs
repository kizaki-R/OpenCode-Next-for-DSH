import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normalizeShownList, PickerStore } from '../lib/picker.js';

assert.deepEqual(normalizeShownList([' a ', 'b', 'a', '', 42, null]), ['a', 'b']);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocn-picker-'));
const pickerPath = path.join(tmpDir, 'picker.json');

try {
  const store = new PickerStore({ path: pickerPath });
  assert.deepEqual(store.get(), { mode: 'auto', shown: [] });

  store.set({ mode: 'manual', shown: ['m1', 'm2', 'm1'] });
  assert.deepEqual(store.get(), { mode: 'manual', shown: ['m1', 'm2'] });

  const reloaded = new PickerStore({ path: pickerPath });
  assert.deepEqual(reloaded.get(), { mode: 'manual', shown: ['m1', 'm2'] });

  reloaded.set({ mode: 'auto', shown: [] });
  assert.deepEqual(reloaded.get(), { mode: 'auto', shown: [] });

  console.log('PASS picker.test.mjs');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
