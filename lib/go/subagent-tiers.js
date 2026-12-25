/**
 * 子代理模型分層標籤（Subagent Tiers）與 DSH 設定片段產生器。
 *
 * 說明：DSH 預設在 spawn 子代理時繼承父會話模型（snapshot-at-spawn）；
 * 透過 `subagent-model-selection-settings` 的 `allowedModels` 白名單可開放
 * 子代理挑選指定模型。本模組提供模型分層標記與一鍵匯出設定 YAML 的輔助功能。
 */

import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { resolveStateFilePath } from '../brand.js';

export const VALID_TIERS = Object.freeze(['none', 'light', 'standard', 'reasoning']);

const TIER_ORDER = Object.freeze({
  light: 0,
  standard: 1,
  reasoning: 2,
  none: 3
});

const LIGHT_RE = /(?:flash|mini|lite|nano|small|fast|haiku|turbo|swift)/i;
const REASONING_RE = /(?:reasoner|reasoning|thinking|think|\br1\b|\bo1\b|\bo3\b|\bo4\b|opus|pro|ultra)/i;

export function defaultSubagentTiersPath() {
  return resolveStateFilePath('tiers');
}

export function suggestSubagentTier(model) {
  if (!model || typeof model !== 'object') return 'none';
  const hay = `${model.id || ''} ${model.name || ''}`;
  if (LIGHT_RE.test(hay)) return 'light';
  if (REASONING_RE.test(hay)) return 'reasoning';
  if (model.capabilities?.reasoning === true && Number(model.limit?.context) >= 128_000) {
    return 'reasoning';
  }
  return 'standard';
}

function normalizeAssignments(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const out = {};
  for (const [rawId, rawTier] of Object.entries(input)) {
    const id = String(rawId).trim();
    const tier = typeof rawTier === 'string' ? rawTier.trim().toLowerCase() : '';
    if (!id || id.length > 200 || !VALID_TIERS.includes(tier)) continue;
    out[id] = tier;
  }
  return out;
}

export class SubagentTierStore {
  #path;
  #assignments = {};
  #loaded = false;

  constructor({ path: filePath } = {}) {
    this.#path = filePath === undefined ? defaultSubagentTiersPath() : filePath;
  }

  get path() {
    return this.#path;
  }

  #load() {
    if (this.#loaded) return;
    this.#loaded = true;
    if (!this.#path) return;
    try {
      if (!fs.existsSync(this.#path)) return;
      const parsed = JSON.parse(fs.readFileSync(this.#path, 'utf8').replace(/^\uFEFF/, ''));
      if (parsed?.version !== 1) return;
      this.#assignments = normalizeAssignments(parsed.assignments);
    } catch {
      this.#assignments = {};
    }
  }

  #persist(next) {
    if (!this.#path) return false;
    try {
      fs.mkdirSync(path.dirname(this.#path), { recursive: true, mode: 0o700 });
      const tmp = `${this.#path}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
      try {
        fs.writeFileSync(tmp, JSON.stringify({ version: 1, assignments: next }, null, 2), {
          encoding: 'utf8',
          mode: 0o600
        });
        fs.renameSync(tmp, this.#path);
      } finally {
        try {
          if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
        } catch {}
      }
      return true;
    } catch {
      return false;
    }
  }

  get() {
    this.#load();
    return { ...this.#assignments };
  }

  getEffectiveTier(model) {
    this.#load();
    if (!model?.id) return 'none';
    if (Object.hasOwn(this.#assignments, model.id)) {
      return this.#assignments[model.id];
    }
    return suggestSubagentTier(model);
  }

  set(modelId, tier) {
    this.#load();
    const id = typeof modelId === 'string' ? modelId.trim() : '';
    const nextTier = typeof tier === 'string' ? tier.trim().toLowerCase() : '';
    if (!id || id.length > 200) {
      throw new TypeError('modelId must be a non-empty string.');
    }
    if (!VALID_TIERS.includes(nextTier)) {
      throw new RangeError(`tier must be one of: ${VALID_TIERS.join(', ')}`);
    }
    const next = { ...this.#assignments, [id]: nextTier };
    this.#assignments = next;
    this.#persist(next);
    return this.get();
  }

  reset(modelId = null) {
    this.#load();
    if (!modelId) {
      this.#assignments = {};
      this.#persist({});
      return {};
    }
    const id = String(modelId).trim();
    if (!Object.hasOwn(this.#assignments, id)) return this.get();
    const next = { ...this.#assignments };
    delete next[id];
    this.#assignments = next;
    this.#persist(next);
    return this.get();
  }
}

function yamlQuote(value) {
  return JSON.stringify(String(value));
}

/**
 * 產生可直接貼進 `~/.dsh/settings.yaml` 的子代理模型白名單設定片段。
 */
export function generateSubagentYaml({ providerId, models = [], assignments = {} } = {}) {
  const safeProvider = typeof providerId === 'string' && providerId.trim() ? providerId.trim() : 'opencode-next';
  const eligible = (Array.isArray(models) ? models : [])
    .filter((m) => m && m.id && m.pickerEligible !== false)
    .map((m) => {
      const explicit = Object.hasOwn(assignments, m.id);
      const tier = explicit ? assignments[m.id] : suggestSubagentTier(m);
      return { id: m.id, tier, explicit };
    })
    .filter((m) => m.tier !== 'none')
    .sort((a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9) || a.id.localeCompare(b.id));

  if (eligible.length === 0) {
    return [
      '# No tiered models selected yet.',
      'subagent-model-selection-settings:',
      '  enabled: true',
      '  allowedModels: []'
    ].join('\n');
  }

  const lines = [
    '# Paste into ~/.dsh/settings.yaml to let DSH choose tiered Go models for subagents.',
    'subagent-model-selection-settings:',
    '  enabled: true',
    '  allowedModels:'
  ];

  const labels = {
    light: 'light / fast',
    standard: 'standard',
    reasoning: 'heavy reasoning'
  };

  for (const item of eligible) {
    lines.push(`    # ${labels[item.tier] || item.tier}`);
    lines.push(`    - provider: ${yamlQuote(safeProvider)}`);
    lines.push(`      model: ${yamlQuote(item.id)}`);
  }

  return lines.join('\n');
}
