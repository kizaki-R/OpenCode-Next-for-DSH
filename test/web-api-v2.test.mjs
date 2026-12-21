import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createWebApiHandler, registerWebApi } from '../lib/web-api.js';
import { createGoService } from '../lib/go/service.js';
import { createStatusReporter } from '../lib/status.js';
import { ContextWindowStore } from '../lib/context-window.js';
import { PickerStore } from '../lib/picker.js';
import { GoUsageLedger } from '../lib/go/usage-ledger.js';
import { SubagentTierStore } from '../lib/go/subagent-tiers.js';
import { GoSettingsStore } from '../lib/go/settings-store.js';

function createMockReq({ method = 'GET', url = '/opencode-next/api/status', headers = {}, body = '' } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = { host: '127.0.0.1:3000', ...headers };
  req.socket = { remoteAddress: '127.0.0.1' };
  process.nextTick(() => {
    if (body) req.emit('data', Buffer.from(body, 'utf8'));
    req.emit('end');
  });
  return req;
}

function createMockRes() {
  let statusCode = 0;
  let headers = {};
  const chunks = [];
  return {
    writeHead(code, h) { statusCode = code; headers = h; },
    end(chunk) { if (chunk) chunks.push(Buffer.from(chunk)); },
    get statusCode() { return statusCode; },
    get headers() { return headers; },
    get text() { return Buffer.concat(chunks).toString('utf8'); },
    json() { return JSON.parse(this.text || '{}'); }
  };
}

const memCreds = new Map([['OPENCODE_GO_API_KEY', 'sk-test-secret-123456']]);
const mockCtx = {
  credentials: {
    async resolve(ref) { return memCreds.get(ref) ?? null; },
    async set(ref, val) { memCreds.set(ref, val); },
    async unset(ref) { memCreds.delete(ref); }
  },
  get(name) { return name === 'credentials' ? this.credentials : undefined; }
};

const mockFetch = async (url) => {
  if (url.endsWith('/usage')) {
    return new Response(JSON.stringify({
      usage: {
        rolling: { status: 'ok', percent: 18, resetsAt: new Date(Date.now() + 3600_000).toISOString() },
        weekly: { status: 'ok', percent: 35, resetsAt: new Date(Date.now() + 86400_000).toISOString() },
        monthly: { status: 'ok', percent: 12, resetsAt: new Date(Date.now() + 86400_000 * 10).toISOString() }
      }
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (url.endsWith('/models')) {
    return new Response(JSON.stringify({
      data: [
        {
          id: 'glm-flash',
          name: 'GLM Flash',
          type: 'chat',
          limit: { context: 128000, output: 16384 },
          capabilities: { toolCall: true, reasoning: true },
          modalities: { input: ['text', 'image'], output: ['text'] }
        },
        {
          id: 'deep-pro',
          name: 'Deep Pro',
          type: 'chat',
          limit: { context: 200000, output: 32000 },
          capabilities: { toolCall: true, reasoning: true },
          modalities: { input: ['text'], output: ['text'] }
        }
      ]
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return new Response('not found', { status: 404 });
};

const goService = createGoService({
  ctx: mockCtx,
  config: { enabled: true, providerId: 'opencode-next', providerName: 'OpenCode Go' },
  fetchFn: mockFetch,
  cacheStore: null,
  pickerStore: new PickerStore({ path: null }),
  contextWindowStore: new ContextWindowStore({ path: null }),
  usageLedger: new GoUsageLedger({ path: null }),
  subagentTierStore: new SubagentTierStore({ path: null }),
  settingsStore: new GoSettingsStore({ path: null, defaultAutoRefreshMinutes: 15 })
});

const statusReporter = createStatusReporter({ goService });
let settingsChangedCount = 0;
const handler = createWebApiHandler({
  goService,
  statusReporter,
  apiPrefix: '/opencode-next/api',
  onSettingsChanged: () => { settingsChangedCount++; }
});

// 1. Cross-site fetch blocked (403, empty body, no-store)
{
  const res = createMockRes();
  await handler(createMockReq({ headers: { 'sec-fetch-site': 'cross-site' } }), res, null);
  assert.equal(res.statusCode, 403);
  assert.equal(res.text, '');
  assert.equal(res.headers['cache-control'], 'no-store');
}

// 2. connection.requestRejection fail-closed
{
  const res = createMockRes();
  await handler(createMockReq(), res, { requestRejection: () => ({ status: 401 }) });
  assert.equal(res.statusCode, 401);
  assert.equal(res.text, '');
}
{
  const res = createMockRes();
  await handler(createMockReq(), res, { requestRejection: () => { throw new Error('boom'); } });
  assert.equal(res.statusCode, 403);
}

// 3. Refresh & verify no plaintext secret leaked
{
  const res = createMockRes();
  await handler(createMockReq({ method: 'POST', url: '/opencode-next/api/go/refresh' }), res, null);
  assert.equal(res.statusCode, 200);
  assert.ok(!res.text.includes('sk-test-secret-123456'), 'API key must never appear in response');
  const data = res.json();
  assert.equal(data.ok, true);
  assert.equal(data.status.go.connectionState, 'connected');
  assert.equal(data.status.go.previewModels.length, 2);
}

// 4. Context override
{
  const res = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    url: '/opencode-next/api/go/context',
    body: JSON.stringify({ modelId: 'glm-flash', contextWindow: 65536 })
  }), res, null);
  assert.equal(res.statusCode, 200);
  assert.equal(goService.getContextWindowOverride('glm-flash'), 65536);
}

// 5. Batch picker
{
  const res = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    url: '/opencode-next/api/go/picker',
    body: JSON.stringify({ modelIds: ['deep-pro'], shown: false })
  }), res, null);
  assert.equal(res.statusCode, 200);
  assert.equal(goService.getPickerModels().length, 1);
  assert.equal(goService.getPickerModels()[0].id, 'glm-flash');
}

// 6. Subagent tiers
{
  const res = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    url: '/opencode-next/api/go/tiers',
    body: JSON.stringify({ modelId: 'deep-pro', tier: 'reasoning' })
  }), res, null);
  assert.equal(res.statusCode, 200);
  assert.ok(res.json().status.go.subagent.yaml.includes('deep-pro'));
}

// 7. Settings auto-refresh triggers callback
{
  const res = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    url: '/opencode-next/api/go/settings',
    body: JSON.stringify({ autoRefreshMinutes: 30 })
  }), res, null);
  assert.equal(res.statusCode, 200);
  assert.equal(settingsChangedCount, 1);
  assert.equal(goService.getSettings().autoRefreshMinutes, 30);
}

// 8. Ledger export & clear
{
  const res = createMockRes();
  await handler(createMockReq({ method: 'GET', url: '/opencode-next/api/go/ledger/export' }), res, null);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().ledger.snapshots.length, 1);
}
{
  const res = createMockRes();
  await handler(createMockReq({ method: 'POST', url: '/opencode-next/api/go/ledger/clear' }), res, null);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().status.go.analytics.snapshotCount, 0);
}

// 9. registerWebApi matches DSH webServer.register({ kind: 'prefix', path, handler })
{
  let registered = null;
  const ctx = {
    inject(deps, fn) {
      assert.deepEqual(deps, ['webServer']);
      fn({
        webServer: {
          register(spec) { registered = spec; return () => {}; }
        },
        effect(fn2) { fn2(); },
        get() { return null; }
      });
    },
    get() { return null; }
  };
  registerWebApi(ctx, { goService, statusReporter, apiPrefix: '/opencode-next-v2-dev/api' });
  assert.equal(registered?.kind, 'prefix');
  assert.equal(registered?.path, '/opencode-next-v2-dev/api');
  assert.equal(typeof registered?.handler, 'function');
}

goService.dispose();
console.log('PASS web-api-v2.test.mjs');
