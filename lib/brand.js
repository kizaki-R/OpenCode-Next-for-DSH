/**
 * 單一品牌與雙開識別來源。
 *
 * 當 `package.json` 的 `name` 為 `opencode-next-v2-dev`（或透過環境變數
 * `OPENCODE_NEXT_CHANNEL=dev` 指定）時，自動切換為「開發雙開」模式：
 *   - 獨立的 plugin id、Settings 分頁名稱與 order
 *   - 獨立的 DSH provider ID
 *   - 獨立的 HTTP API 路由前綴
 *   - 獨立的本機快取、帳本、勾選、分層與 Context Window 檔案
 *   - 共用唯讀的 DSH `OPENCODE_GO_API_KEY` 憑證 ref（避免重複貼金鑰）
 *
 * 發布正式 `2.0.0` 時只需將 `package.json` / `cordis.patch.yml` 切回
 * `opencode-next`（可用 `scripts/switch-channel.mjs prod`）。
 */

import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROD_PACKAGE_NAME = 'opencode-next';
export const DEV_PACKAGE_NAME = 'opencode-next-v2-dev';

function readPackageManifest() {
  try {
    const manifestPath = fileURLToPath(new URL('../package.json', import.meta.url));
    const text = readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(text);
  } catch {
    return { name: PROD_PACKAGE_NAME, version: '2.0.0' };
  }
}

export function resolveBrand(options = {}) {
  const manifest = options.manifest ?? readPackageManifest();
  const pkgName = typeof manifest?.name === 'string' && manifest.name.trim()
    ? manifest.name.trim()
    : PROD_PACKAGE_NAME;
  const version = typeof manifest?.version === 'string' && manifest.version.trim()
    ? manifest.version.trim()
    : '2.0.0';
  const envChannel = (options.env ?? process.env)?.OPENCODE_NEXT_CHANNEL;
  const isDev = envChannel === 'dev'
    ? true
    : (envChannel === 'prod' ? false : pkgName === DEV_PACKAGE_NAME);

  const id = isDev ? DEV_PACKAGE_NAME : PROD_PACKAGE_NAME;
  const statePrefix = isDev ? 'opencode-next-v2-dev' : 'opencode-next';

  return Object.freeze({
    isDev,
    channel: isDev ? 'dev' : 'prod',
    packageName: pkgName,
    version,
    pluginId: id,
    providerId: id,
    providerName: isDev ? 'OpenCode Go v2 (Dev)' : 'OpenCode Go',
    navLabel: isDev ? 'OpenCode-Next v2 (Dev)' : 'OpenCode-Next',
    navOrder: isDev ? 16 : 14,
    apiPrefix: `/${id}/api`,
    styleId: `${id}-settings-style`,
    storagePrefix: id,
    statePrefix,
    stateFiles: Object.freeze({
      cache: isDev ? 'opencode-next-v2-dev.cache.json' : 'opencode-go.cache.json',
      picker: `${statePrefix}.go-picker.json`,
      context: isDev ? 'opencode-next-v2-dev.context.json' : 'opencode-next.go-context.json',
      ledger: `${statePrefix}.usage-ledger.json`,
      tiers: `${statePrefix}.subagent-tiers.json`,
      settings: `${statePrefix}.go-settings.json`
    })
  });
}

export const BRAND = resolveBrand();

export function getDshHome(env = process.env) {
  return env?.DSH_HOME || join(homedir(), '.dsh');
}

export function resolveStateFilePath(key, options = {}) {
  const brand = options.brand ?? BRAND;
  const fileName = brand.stateFiles[key];
  if (!fileName) {
    throw new Error(`Unknown state file key: ${key}`);
  }
  return join(getDshHome(options.env), fileName);
}
