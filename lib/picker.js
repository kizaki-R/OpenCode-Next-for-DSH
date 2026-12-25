/**
 * 模型選單勾選名單持久化。
 *
 *   - `auto`（預設）：所有符合資格的 Go 模型都會出現在 DSH 模型選單。
 *   - `manual`：僅勾選的模型會出現在 DSH 模型選單。
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { resolveStateFilePath } from './brand.js';

export function defaultGoPickerPath() {
  return resolveStateFilePath('picker');
}

export function normalizeShownList(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const id = raw.trim();
    if (id === '' || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= 500) break;
  }
  return out;
}

export class PickerStore {
  #path;
  #state = { mode: 'auto', shown: [] };
  #loaded = false;

  constructor({ path } = {}) {
    this.#path = path === undefined ? defaultGoPickerPath() : path;
  }

  get path() {
    return this.#path;
  }

  #load() {
    if (this.#loaded) return;
    this.#loaded = true;
    if (!this.#path) return;
    try {
      if (!existsSync(this.#path)) return;
      const text = readFileSync(this.#path, 'utf8').replace(/^\uFEFF/, '');
      const parsed = JSON.parse(text);
      this.#state = {
        mode: parsed?.mode === 'manual' ? 'manual' : 'auto',
        shown: normalizeShownList(parsed?.shown)
      };
    } catch {
      this.#state = { mode: 'auto', shown: [] };
    }
  }

  get() {
    this.#load();
    return { mode: this.#state.mode, shown: [...this.#state.shown] };
  }

  set({ mode, shown } = {}) {
    this.#load();
    const next = {
      mode: mode === 'manual' ? 'manual' : 'auto',
      shown: shown === undefined
        ? [...this.#state.shown]
        : normalizeShownList(shown)
    };
    this.#state = next;
    if (!this.#path) return this.get();
    try {
      mkdirSync(dirname(this.#path), { recursive: true });
      const temporary = `${this.#path}.tmp`;
      writeFileSync(temporary, JSON.stringify({ version: 1, ...next }, null, 2), 'utf8');
      renameSync(temporary, this.#path);
    } catch {
      // 寫入失敗時仍維持記憶體狀態生效
    }
    return this.get();
  }
}
