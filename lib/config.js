import {
  GO_PROVIDER,
  GO_PROVIDER_NAME,
  GO_CREDENTIAL_ENV_VAR,
  GO_DEFAULT_FIRST_EVENT_MS,
  GO_DEFAULT_STREAM_IDLE_MS,
  GO_DEFAULT_AUTO_REFRESH_MINUTES,
  DEFAULT_IMAGE_PIXEL_BUDGET,
  DEFAULT_IMAGE_MAX_BYTES
} from './constants.js';

/**
 * 取得 schemastery：
 *   1. 正規安裝路徑 `@deepseek-ai/schemastery`
 *   2. 開發機 junction/link 環境下從 `DSH_HOME` / `DSH_PROFILE_DIR` 解析
 *   3. 內建 stub（缺席時保留預設值並可正常載入）
 */
let Schema = null;
try {
  const mod = await import('@deepseek-ai/schemastery');
  Schema = mod.default || mod;
} catch {
  try {
    const { createRequire } = await import('node:module');
    const { join } = await import('node:path');
    const home = process.env.DSH_HOME
      || join(process.env.USERPROFILE || process.env.HOME || '', '.dsh');
    const profileDir = process.env.DSH_PROFILE_DIR
      || join(home, 'profiles', process.env.DSH_PROFILE || 'desktop');
    const require = createRequire(join(profileDir, '__dsh_resolve__.js'));
    Schema = require('@deepseek-ai/schemastery');
    if (Schema && Schema.default) Schema = Schema.default;
  } catch {
    const stub = (defaultValue) => ({
      default: (v) => stub(v === undefined ? defaultValue : v),
      description: () => stub(defaultValue),
      min: () => stub(defaultValue),
      max: () => stub(defaultValue),
      '~standard': { validate: (val) => ({ value: val === undefined ? defaultValue : val }) }
    });
    Schema = {
      object: (fields) => {
        const obj = {
          default: () => obj,
          description: () => obj,
          '~standard': {
            validate: (val = {}) => {
              const value = {};
              for (const [key, field] of Object.entries(fields)) {
                const res = field?.['~standard']?.validate?.(val[key]);
                value[key] = res?.value;
              }
              return { value };
            }
          }
        };
        return obj;
      },
      string: () => stub(''),
      number: () => stub(0),
      boolean: () => stub(false)
    };
  }
}

export const Config = Schema.object({
  enabled: Schema.boolean()
    .default(true)
    .description('Enable the OpenCode Go provider (default: true).'),

  providerId: Schema.string()
    .default(GO_PROVIDER)
    .description(`Provider ID in DSH (default: "${GO_PROVIDER}").`),

  providerName: Schema.string()
    .default(GO_PROVIDER_NAME)
    .description('Display name in DSH model picker.'),

  credentialRef: Schema.string()
    .default(GO_CREDENTIAL_ENV_VAR)
    .description('DSH credential key / environment variable name for the OpenCode Console Personal API Key.'),

  cachePath: Schema.string()
    .default('')
    .description('Optional custom path for cached Go status & models (empty uses the default state file).'),

  pickerPath: Schema.string()
    .default('')
    .description('Optional custom path for Go picker visibility selections.'),

  ledgerPath: Schema.string()
    .default('')
    .description('Optional custom path for the local usage snapshot & per-model ledger JSON.'),

  contextPath: Schema.string()
    .default('')
    .description('Optional custom path for per-model context window overrides.'),

  tiersPath: Schema.string()
    .default('')
    .description('Optional custom path for subagent tier assignments.'),

  settingsPath: Schema.string()
    .default('')
    .description('Optional custom path for UI-editable Go preferences (e.g. auto-refresh interval).'),

  firstEventTimeoutMs: Schema.number()
    .min(1000)
    .default(GO_DEFAULT_FIRST_EVENT_MS)
    .description('Timeout in milliseconds waiting for the first SSE event from OpenCode Go.'),

  streamIdleTimeoutMs: Schema.number()
    .min(1000)
    .default(GO_DEFAULT_STREAM_IDLE_MS)
    .description('Timeout in milliseconds for stream idle watchdog between SSE chunks.'),

  autoRefreshMinutes: Schema.number()
    .min(0)
    .default(GO_DEFAULT_AUTO_REFRESH_MINUTES)
    .description('Default background /usage refresh interval in minutes (0 disables automatic polling).'),

  imagePixelBudget: Schema.number()
    .min(10000)
    .default(DEFAULT_IMAGE_PIXEL_BUDGET)
    .description('Pixel budget per request image (default: 640000). Fixed to preserve attachment cache keys.'),

  imageMaxBytes: Schema.number()
    .min(65536)
    .default(DEFAULT_IMAGE_MAX_BYTES)
    .description('Encoded byte target per request image (default: 2 MiB).')
});

function finitePositiveOrDefault(raw, fallback, min = 0) {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min) return fallback;
  return num;
}

export function resolveConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  if (Config && Config['~standard'] && typeof Config['~standard'].validate === 'function') {
    const res = Config['~standard'].validate(src);
    if (res.issues) {
      const msg = res.issues.map((i) => i.message).join('; ');
      throw new Error(`opencode-next config error: ${msg}`);
    }
    return res.value;
  }

  return {
    enabled: src.enabled !== false,
    providerId: (typeof src.providerId === 'string' && src.providerId.trim()) || GO_PROVIDER,
    providerName: (typeof src.providerName === 'string' && src.providerName.trim()) || GO_PROVIDER_NAME,
    credentialRef: (typeof src.credentialRef === 'string' && src.credentialRef.trim()) || GO_CREDENTIAL_ENV_VAR,
    cachePath: typeof src.cachePath === 'string' ? src.cachePath : '',
    pickerPath: typeof src.pickerPath === 'string' ? src.pickerPath : '',
    ledgerPath: typeof src.ledgerPath === 'string' ? src.ledgerPath : '',
    contextPath: typeof src.contextPath === 'string' ? src.contextPath : '',
    tiersPath: typeof src.tiersPath === 'string' ? src.tiersPath : '',
    settingsPath: typeof src.settingsPath === 'string' ? src.settingsPath : '',
    firstEventTimeoutMs: finitePositiveOrDefault(src.firstEventTimeoutMs, GO_DEFAULT_FIRST_EVENT_MS, 1000),
    streamIdleTimeoutMs: finitePositiveOrDefault(src.streamIdleTimeoutMs, GO_DEFAULT_STREAM_IDLE_MS, 1000),
    autoRefreshMinutes: finitePositiveOrDefault(src.autoRefreshMinutes, GO_DEFAULT_AUTO_REFRESH_MINUTES, 0),
    imagePixelBudget: finitePositiveOrDefault(src.imagePixelBudget, DEFAULT_IMAGE_PIXEL_BUDGET, 10000),
    imageMaxBytes: finitePositiveOrDefault(src.imageMaxBytes, DEFAULT_IMAGE_MAX_BYTES, 65536)
  };
}
