/**
 * 設定頁可調整的 UI 偏好設定（例如背景 `/usage` 自動刷新間隔）。
 * 僅儲存非機密偏好數值。
 */

import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { resolveStateFilePath } from '../brand.js';
import { GO_DEFAULT_AUTO_REFRESH_MINUTES } from '../constants.js';

export const ALLOWED_REFRESH_MINUTES = Object.freeze([0, 5, 15, 30, 60]);

export function defaultGoSettingsPath() {
  return resolveStateFilePath('settings');
}

export class GoSettingsStore {
  #path;
  #defaultRefreshMinutes;
  #state = null;

  constructor({ path: filePath, defaultAutoRefreshMinutes = GO_DEFAULT_AUTO_REFRESH_MINUTES } = {}) {
    this.#path = filePath === undefined ? defaultGoSettingsPath() : filePath;
    this.#defaultRefreshMinutes = Number.isFinite(defaultAutoRefreshMinutes) && defaultAutoRefreshMinutes >= 0
      ? Math.round(defaultAutoRefreshMinutes)
      : GO_DEFAULT_AUTO_REFRESH_MINUTES;
  }

  get path() {
    return this.#path;
  }

  #load() {
    if (this.#state) return;
    this.#state = { autoRefreshMinutes: this.#defaultRefreshMinutes };
    if (!this.#path) return;
    try {
      if (!fs.existsSync(this.#path)) return;
      const parsed = JSON.parse(fs.readFileSync(this.#path, 'utf8').replace(/^\uFEFF/, ''));
      if (parsed?.version !== 1) return;
      const val = Number(parsed.autoRefreshMinutes);
      if (Number.isFinite(val) && val >= 0 && val <= 1440) {
        this.#state.autoRefreshMinutes = Math.round(val);
      }
    } catch {
      this.#state = { autoRefreshMinutes: this.#defaultRefreshMinutes };
    }
  }

  get() {
    this.#load();
    return { ...this.#state };
  }

  set(patch = {}) {
    this.#load();
    const next = { ...this.#state };
    if (Object.hasOwn(patch, 'autoRefreshMinutes')) {
      const val = Number(patch.autoRefreshMinutes);
      if (!Number.isFinite(val) || val < 0 || val > 1440) {
        throw new RangeError('autoRefreshMinutes must be a number between 0 and 1440.');
      }
      next.autoRefreshMinutes = Math.round(val);
    }
    this.#state = next;
    if (this.#path) {
      try {
        fs.mkdirSync(path.dirname(this.#path), { recursive: true, mode: 0o700 });
        const tmp = `${this.#path}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
        try {
          fs.writeFileSync(tmp, JSON.stringify({ version: 1, ...next }, null, 2), {
            encoding: 'utf8',
            mode: 0o600
          });
          fs.renameSync(tmp, this.#path);
        } finally {
          try {
            if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
          } catch {}
        }
      } catch {}
    }
    return this.get();
  }
}
