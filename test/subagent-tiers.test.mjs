import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateSubagentYaml, SubagentTierStore, suggestSubagentTier } from '../lib/go/subagent-tiers.js';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocn-tiers-'));
const tiersPath = path.join(tmpDir, 'tiers.json');

try {
  assert.equal(suggestSubagentTier({ id: 'gemini-flash', capabilities: {} }), 'light');
  assert.equal(suggestSubagentTier({ id: 'deepseek-r1', capabilities: { reasoning: true } }), 'reasoning');
  assert.equal(suggestSubagentTier({ id: 'general-chat', capabilities: { reasoning: false }, limit: { context: 64000 } }), 'standard');
  assert.equal(suggestSubagentTier({ id: 'deep-thinker', capabilities: { reasoning: true }, limit: { context: 200000 } }), 'reasoning');

  const store = new SubagentTierStore({ path: tiersPath });
  store.set('general-chat', 'light');
  store.set('gemini-flash', 'none');

  const reloaded = new SubagentTierStore({ path: tiersPath });
  assert.equal(reloaded.getEffectiveTier({ id: 'general-chat' }), 'light');
  assert.equal(reloaded.getEffectiveTier({ id: 'gemini-flash' }), 'none');
  assert.equal(reloaded.getEffectiveTier({ id: 'deepseek-r1' }), 'reasoning');

  const yaml = generateSubagentYaml({
    providerId: 'opencode-next',
    models: [
      { id: 'deepseek-r1', pickerEligible: true },
      { id: 'general-chat', pickerEligible: true },
      { id: 'gemini-flash', pickerEligible: true },
      { id: 'embed-only', pickerEligible: false }
    ],
    assignments: reloaded.get()
  });

  assert.ok(yaml.includes('subagent-model-selection-settings:'));
  assert.ok(yaml.includes('provider: "opencode-next"'));
  assert.ok(yaml.includes('model: "general-chat"'));
  assert.ok(yaml.includes('model: "deepseek-r1"'));
  assert.ok(!yaml.includes('gemini-flash'), 'tier none must be excluded');
  assert.ok(!yaml.includes('embed-only'), 'ineligible model must be excluded');
  assert.ok(yaml.indexOf('general-chat') < yaml.indexOf('deepseek-r1'), 'light must precede reasoning');

  reloaded.reset();
  assert.deepEqual(reloaded.get(), {});

  console.log('PASS subagent-tiers.test.mjs');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
