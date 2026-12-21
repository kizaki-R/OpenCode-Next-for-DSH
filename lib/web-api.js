/**
 * OpenCode-Next v2.0.0 同源 HTTP API（純 Go）。
 *
 * 保留雙層准入驗證（fail-closed）：
 *   1. 若宿主提供 `connection.requestRejection({ headers })`，優先採用。
 *   2. 拒絕 `sec-fetch-site: cross-site`。
 *   3. 若宿主未提供 `connection`，退回 `isAllowedLocalRequest()` 本機來源檢查。
 *
 * 絕不回傳任何明文 API Key。
 */

import { BRAND } from './brand.js';
import { MIN_CONTEXT_WINDOW, MAX_CONTEXT_WINDOW } from './context-window.js';
import { VALID_TIERS } from './go/subagent-tiers.js';
import { redactSecret } from './go/credentials.js';

const MAX_BODY_BYTES = 64 * 1024;

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  response.end(JSON.stringify(payload));
}

function sendEmpty(response, status) {
  response.writeHead(status, { 'cache-control': 'no-store' });
  response.end();
}

function sendMethodNotAllowed(response) {
  return sendJson(response, 405, { ok: false, error: 'method_not_allowed' });
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('request body too large'));
        request.destroy?.();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

async function readJsonBody(request) {
  const raw = await readBody(request);
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

function isLoopbackHost(rawHost) {
  if (!rawHost || typeof rawHost !== 'string') return false;
  const host = rawHost.trim().toLowerCase();
  if (host.startsWith('[')) {
    const close = host.indexOf(']');
    if (close === -1) return false;
    return host.slice(1, close) === '::1';
  }
  const bare = host.split(':')[0];
  return bare === '127.0.0.1' || bare === 'localhost';
}

export function isAllowedLocalRequest(request) {
  const headers = request?.headers || {};
  const secFetchSite = String(headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') return false;

  const remote = request?.socket?.remoteAddress;
  if (remote && remote !== '127.0.0.1' && remote !== '::1' && remote !== '::ffff:127.0.0.1') {
    return false;
  }

  const origin = headers.origin;
  if (origin && typeof origin === 'string') {
    try {
      const parsed = new URL(origin);
      if (!isLoopbackHost(parsed.host)) return false;
    } catch {
      return false;
    }
  }

  const host = headers.host;
  if (host && !isLoopbackHost(host)) return false;
  return true;
}

function isCrossSiteFetch(request) {
  const headers = request?.headers;
  if (!headers || typeof headers !== 'object') return false;
  const secFetchSite = typeof headers.get === 'function'
    ? headers.get('sec-fetch-site')
    : (headers['sec-fetch-site'] ?? headers['Sec-Fetch-Site']);
  return (
    typeof secFetchSite === 'string' &&
    secFetchSite !== '' &&
    secFetchSite !== 'same-origin' &&
    secFetchSite !== 'none'
  );
}

export function checkAdmission(request, connection) {
  if (isCrossSiteFetch(request)) {
    return { ok: false, status: 403 };
  }

  const headers = request?.headers || {};
  if (connection && typeof connection.requestRejection === 'function') {
    try {
      const rejection = connection.requestRejection({ headers });
      if (rejection) {
        const status = Number.isInteger(rejection.status) && rejection.status >= 400
          ? rejection.status
          : (typeof rejection === 'number' && rejection >= 400 ? rejection : 403);
        return { ok: false, status };
      }
      return { ok: true };
    } catch {
      // Fail-closed
      return { ok: false, status: 403 };
    }
  }

  return isAllowedLocalRequest(request) ? { ok: true } : { ok: false, status: 403 };
}

export function createWebApiHandler({
  goService,
  statusReporter,
  onAdaptersUpdated,
  onSettingsChanged,
  apiPrefix = BRAND.apiPrefix
} = {}) {
  const notify = () => {
    try { onAdaptersUpdated?.(); } catch {}
  };

  const getRange = (urlObj) => {
    const raw = urlObj.searchParams.get('range') || '7d';
    return ['today', '7d', '30d', 'all'].includes(raw) ? raw : '7d';
  };

  return async function handleApiRequest(request, response, connection = null) {
    const admission = checkAdmission(request, connection);
    if (!admission.ok) {
      return sendEmpty(response, admission.status);
    }

    let urlObj;
    try {
      urlObj = new URL(request.url || '/', 'http://127.0.0.1');
    } catch {
      return sendJson(response, 400, { ok: false, error: 'invalid_url' });
    }

    if (!urlObj.pathname.startsWith(`${apiPrefix}/`)) {
      return sendJson(response, 404, { ok: false, error: 'not_found' });
    }

    const subPath = urlObj.pathname.slice(apiPrefix.length + 1);
    const method = (request.method || 'GET').toUpperCase();

    try {
      if (subPath === 'status') {
        if (method !== 'GET') return sendMethodNotAllowed(response);
        const range = getRange(urlObj);
        return sendJson(response, 200, { ok: true, status: statusReporter({ range }) });
      }

      if (subPath === 'usage/analytics') {
        if (method !== 'GET') return sendMethodNotAllowed(response);
        const range = getRange(urlObj);
        return sendJson(response, 200, { ok: true, analytics: goService.getAnalytics(range) });
      }

      if (subPath === 'go/refresh') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        const range = getRange(urlObj);
        await goService.refresh({ reason: 'manual' });
        notify();
        return sendJson(response, 200, { ok: true, status: statusReporter({ range }) });
      }

      if (subPath === 'go/clear') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        const range = getRange(urlObj);
        goService.clear();
        notify();
        return sendJson(response, 200, { ok: true, status: statusReporter({ range }) });
      }

      if (subPath === 'go/credential') {
        if (method === 'POST') {
          let body;
          try { body = await readJsonBody(request); } catch {
            return sendJson(response, 400, { ok: false, error: 'invalid_json' });
          }
          const rawKey = typeof body?.apiKey === 'string' ? body.apiKey : (typeof body?.key === 'string' ? body.key : '');
          const res = await goService.saveCredential(rawKey);
          if (!res.ok) {
            return sendJson(response, 400, {
              ok: false,
              error: res.error,
              message: redactSecret(res.message || 'Failed to save API key.', rawKey),
              status: statusReporter()
            });
          }
          await goService.refresh({ reason: 'credential-saved' });
          notify();
          return sendJson(response, 200, { ok: true, status: statusReporter() });
        }
        if (method === 'DELETE') {
          const res = await goService.clearCredential();
          if (!res.ok) {
            return sendJson(response, 400, {
              ok: false,
              error: res.error,
              message: res.message,
              status: statusReporter()
            });
          }
          notify();
          return sendJson(response, 200, { ok: true, status: statusReporter() });
        }
        return sendMethodNotAllowed(response);
      }

      if (subPath === 'go/credential/clear') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        const res = await goService.clearCredential();
        if (!res.ok) {
          return sendJson(response, 400, {
            ok: false,
            error: res.error,
            message: res.message,
            status: statusReporter()
          });
        }
        notify();
        return sendJson(response, 200, { ok: true, status: statusReporter() });
      }

      if (subPath === 'go/picker') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        let body;
        try { body = await readJsonBody(request); } catch {
          return sendJson(response, 400, { ok: false, error: 'invalid_json' });
        }
        if (body?.mode === 'auto') {
          goService.resetPicker();
        } else if (Array.isArray(body?.modelIds)) {
          goService.setPickerBatch(body.modelIds, body.shown === true);
        } else if (typeof body?.modelId === 'string') {
          const updated = goService.setPickerShown(body.modelId, body.shown === true);
          if (!updated) {
            return sendJson(response, 400, { ok: false, error: 'model_not_eligible' });
          }
        } else {
          return sendJson(response, 400, { ok: false, error: 'invalid_picker_payload' });
        }
        notify();
        return sendJson(response, 200, { ok: true, status: statusReporter() });
      }

      if (subPath === 'go/context') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        let body;
        try { body = await readJsonBody(request); } catch {
          return sendJson(response, 400, { ok: false, error: 'invalid_json' });
        }
        const modelId = typeof body?.modelId === 'string' ? body.modelId.trim() : '';
        if (!modelId) {
          return sendJson(response, 400, { ok: false, error: 'missing_model_id' });
        }
        if (body?.reset === true || body?.contextWindow === null) {
          goService.resetContextWindow(modelId);
        } else {
          const value = Number(body?.contextWindow);
          if (!Number.isSafeInteger(value) || value < MIN_CONTEXT_WINDOW || value > MAX_CONTEXT_WINDOW) {
            return sendJson(response, 400, {
              ok: false,
              error: 'invalid_context_window',
              min: MIN_CONTEXT_WINDOW,
              max: MAX_CONTEXT_WINDOW
            });
          }
          goService.setContextWindow(modelId, value);
        }
        notify();
        return sendJson(response, 200, { ok: true, status: statusReporter() });
      }

      if (subPath === 'go/tiers') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        let body;
        try { body = await readJsonBody(request); } catch {
          return sendJson(response, 400, { ok: false, error: 'invalid_json' });
        }
        if (body?.reset === true) {
          goService.resetSubagentTiers(typeof body?.modelId === 'string' ? body.modelId : null);
        } else {
          const modelId = typeof body?.modelId === 'string' ? body.modelId.trim() : '';
          const tier = typeof body?.tier === 'string' ? body.tier.trim().toLowerCase() : '';
          if (!modelId || !VALID_TIERS.includes(tier)) {
            return sendJson(response, 400, { ok: false, error: 'invalid_tier_payload' });
          }
          goService.setSubagentTier(modelId, tier);
        }
        return sendJson(response, 200, { ok: true, status: statusReporter() });
      }

      if (subPath === 'go/settings') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        let body;
        try { body = await readJsonBody(request); } catch {
          return sendJson(response, 400, { ok: false, error: 'invalid_json' });
        }
        try {
          const patch = {};
          if (Object.hasOwn(body, 'autoRefreshMinutes')) {
            patch.autoRefreshMinutes = Number(body.autoRefreshMinutes);
          }
          goService.updateSettings(patch);
          try { onSettingsChanged?.(); } catch {}
        } catch (err) {
          return sendJson(response, 400, { ok: false, error: 'invalid_settings', message: err?.message });
        }
        return sendJson(response, 200, { ok: true, status: statusReporter() });
      }

      if (subPath === 'go/ledger/clear') {
        if (method !== 'POST') return sendMethodNotAllowed(response);
        goService.clearLedger();
        return sendJson(response, 200, { ok: true, status: statusReporter({ range: getRange(urlObj) }) });
      }

      if (subPath === 'go/ledger/export') {
        if (method !== 'GET') return sendMethodNotAllowed(response);
        return sendJson(response, 200, {
          ok: true,
          exportedAt: Date.now(),
          ledger: goService.exportLedger()
        });
      }

      return sendJson(response, 404, { ok: false, error: 'not_found' });
    } catch (err) {
      return sendJson(response, 500, {
        ok: false,
        error: 'internal_error',
        message: String(err?.message || 'Unexpected error.')
      });
    }
  };
}

export function registerWebApi(ctx, deps) {
  const apiPrefix = deps?.apiPrefix || BRAND.apiPrefix;
  const handler = createWebApiHandler({ ...deps, apiPrefix });

  const resolveConnection = (webCtx) => {
    try {
      return webCtx?.get?.('connection') ?? ctx?.get?.('connection') ?? webCtx?.connection ?? ctx?.connection ?? null;
    } catch {
      return null;
    }
  };

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], (webCtx) => {
      const register = () => webCtx.webServer.register({
        kind: 'prefix',
        path: apiPrefix,
        handler: async (request, response) => {
          await handler(request, response, resolveConnection(webCtx));
        }
      });
      if (typeof webCtx.effect === 'function') {
        webCtx.effect(register);
      } else {
        register();
      }
    });
  } else {
    const server = ctx.get?.('webServer') ?? ctx.webServer;
    if (server && typeof server.register === 'function') {
      server.register({
        kind: 'prefix',
        path: apiPrefix,
        handler: async (request, response) => {
          await handler(request, response, resolveConnection(ctx));
        }
      });
    }
  }
}
