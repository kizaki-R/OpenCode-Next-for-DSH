import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const uiSource = fs.readFileSync(path.join(root, 'lib', 'ui.js'), 'utf8');

// 1. Verify module loads cleanly under window.__ModuleLoader__
let loaded = null;
const mockReact = {
  createElement(type, props, ...children) { return { type, props: props || {}, children }; },
  useState(init) { return [typeof init === 'function' ? init() : init, () => {}]; },
  useEffect() {},
  useCallback(fn) { return fn; }
};

const sandbox = {
  window: {
    __ModuleLoader__: {
      load(def) { loaded = def; }
    },
    localStorage: { getItem: () => null, setItem: () => {} }
  },
  navigator: { language: 'en-US' },
  document: undefined,
  console,
  setTimeout,
  clearTimeout,
  fetch: async () => ({ ok: true, json: async () => ({ ok: true, status: {} }) }),
  Date,
  Math,
  Number,
  String,
  Array,
  Object,
  RegExp,
  JSON,
  encodeURIComponent
};
vm.runInNewContext(uiSource, sandbox, { filename: 'lib/ui.js' });

assert.ok(loaded && typeof loaded.factory === 'function', 'ui.js must register with __ModuleLoader__');
const plugin = loaded.factory((name) => {
  assert.equal(name, 'react');
  return mockReact;
});

assert.ok(plugin.inject.includes('slots'));
assert.ok(plugin.inject.includes('locale'));

// 2. Register plugin and inspect dictionaries & settings slot
let registeredDict = null;
let registeredSlot = null;
plugin.apply({
  locale: {
    addLanguage() {},
    register(_ns, dict) { registeredDict = dict; }
  },
  slots: {
    inject(_name, fn) { fn(); },
    register(meta, component) { registeredSlot = { meta, component }; }
  },
  effect() {}
});

assert.ok(registeredDict, 'locale dictionaries must be registered');
assert.ok(registeredSlot, 'settings.section slot must be registered');
assert.equal(registeredSlot.meta.name, 'settings.section');
assert.equal(registeredSlot.meta.id, plugin.name);

// 3. Key parity across en / zh / zh-Hant
const enKeys = Object.keys(registeredDict.en).sort();
const zhKeys = Object.keys(registeredDict.zh).sort();
const hantKeys = Object.keys(registeredDict['zh-Hant']).sort();
assert.deepEqual(zhKeys, enKeys, 'zh keys must match en keys');
assert.deepEqual(hantKeys, enKeys, 'zh-Hant keys must match en keys');

// 4. English dictionary must contain zero CJK characters
for (const [key, val] of Object.entries(registeredDict.en)) {
  assert.ok(!/[\u4e00-\u9fff]/.test(val), `en.${key} contains CJK characters: ${val}`);
}

// 5. Traditional Chinese dictionary must not contain Simplified/non-TW terms
const REAL_SIMP_ONLY = ['订阅', '仪表盘', '缓存', '导出', '设置', '错误', '记录', '默认', '验证', '响应', '密钥', '账本', '复制', '确认', '刷新', '连接', '断连', '权限', '凭据', '代码', '文件', '运行', '接口', '用户', '优化', '数据', '网络', '项目', '支持', '信息', '质量'];
for (const [key, val] of Object.entries(registeredDict['zh-Hant'])) {
  for (const bad of REAL_SIMP_ONLY) {
    assert.ok(!val.includes(bad), `zh-Hant.${key} contains Simplified/non-TW term "${bad}": ${val}`);
  }
}

// 6. CSS uses isolated .ocg2-* prefix (zero collision with v1.1.2 .ocoa-*)
assert.ok(uiSource.includes('.ocg2-page'));
assert.ok(uiSource.includes('.ocg2-tooltip'), 'tooltip styles must exist');
assert.ok(!uiSource.includes('.ocoa-'));

// 7. New v2 UI features present (events tab, model refresh, chart mode toggle)
assert.ok(uiSource.includes("['events', t('tabEvents')]"), 'standalone events tab must be registered');
assert.ok(registeredDict.en.tabEvents && registeredDict.zh.tabEvents && registeredDict['zh-Hant'].tabEvents);
assert.ok(registeredDict.en.refreshModels && registeredDict.zh.refreshModels && registeredDict['zh-Hant'].refreshModels);
assert.ok(registeredDict.en.projLimitReached && registeredDict.en.chartModeModels && registeredDict.en.topModelStat);
assert.ok(uiSource.includes('renderEvents()'), 'renderEvents must be wired');
assert.ok(uiSource.includes("t('refreshModels')"), 'refresh models button must be wired');

// 8. No free lane leftovers in UI
assert.ok(!uiSource.includes('FreeUsageLimitError'));
assert.ok(!uiSource.includes('bunTransport'));
assert.ok(!uiSource.includes('deviceCode'));

console.log(`PASS go-ui-v2.test.mjs (${enKeys.length} i18n keys verified)`);
