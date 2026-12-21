/**
 * OpenCode-Next v2.0.0 — 純 OpenCode Go 訂閱制 DSH Provider。
 *
 * 僅支援具名匯出（無 export default），避免 Cordis loader 的 unwrapExports
 * 遮蔽 name / Config / apply。
 */

import { BRAND } from './brand.js';
import { Config, resolveConfig } from './config.js';
import { PROVIDER, PROVIDER_NAME, GO_PROVIDER, GO_PROVIDER_NAME } from './constants.js';
import { createGoService } from './go/service.js';
import { OpenCodeGoAdapter } from './go/adapter.js';
import { createStatusReporter } from './status.js';
import { registerWebApi } from './web-api.js';

export const name = BRAND.pluginId;
export const inject = ['llm'];
export { Config };

export function apply(ctx, config) {
  const resolved = resolveConfig(config);
  const providerId = resolved.providerId || BRAND.providerId;
  const providerName = resolved.providerName || BRAND.providerName;

  const resolveAttachments = () => {
    try {
      return ctx.get?.('attachments');
    } catch {
      return undefined;
    }
  };

  const goService = createGoService({
    ctx,
    version: BRAND.version,
    config: {
      ...resolved,
      enabled: resolved.enabled !== false,
      providerId,
      providerName
    }
  });

  let goAdapter = null;
  if (resolved.enabled !== false) {
    goAdapter = new OpenCodeGoAdapter(goService, {
      providerId,
      providerName,
      firstEventTimeoutMs: resolved.firstEventTimeoutMs,
      streamIdleTimeoutMs: resolved.streamIdleTimeoutMs,
      resolveAttachments,
      imagePixelBudget: resolved.imagePixelBudget,
      imageMaxBytes: resolved.imageMaxBytes
    });
    ctx.llm.registerAdapter([providerId], goAdapter);
  }

  const notifyAdaptersUpdated = () => {
    if (typeof ctx.emit === 'function') {
      try {
        ctx.emit('llm/adapters-updated');
      } catch (err) {
        ctx.logger?.warn?.(`[${BRAND.pluginId}] Could not emit adapters-updated: ${err.message}`);
      }
    }
  };

  let refreshTimer = null;
  let disposed = false;

  const scheduleAutoRefresh = () => {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = null;
    }
    if (disposed || !goAdapter) return;
    const minutes = Number(goService.getSettings?.()?.autoRefreshMinutes ?? 0);
    if (!Number.isFinite(minutes) || minutes <= 0) return;
    const intervalMs = Math.max(60_000, Math.round(minutes) * 60_000);
    refreshTimer = setInterval(() => {
      if (disposed) return;
      const status = goService.getStatus({ includeAnalytics: false });
      if (!status?.credential?.present) return;
      void goService.refresh({ reason: 'auto-poll' })
        .then(() => {
          if (!disposed) notifyAdaptersUpdated();
        })
        .catch(() => {});
    }, intervalMs);
    refreshTimer.unref?.();
  };

  const log = (level, message) => ctx.logger?.[level]?.(`[${BRAND.pluginId}] ${message}`);

  try {
    const statusReporter = createStatusReporter({
      goService,
      config: {
        providerId,
        providerName,
        firstEventTimeoutMs: resolved.firstEventTimeoutMs,
        streamIdleTimeoutMs: resolved.streamIdleTimeoutMs,
        imagePixelBudget: resolved.imagePixelBudget,
        imageMaxBytes: resolved.imageMaxBytes
      }
    });

    registerWebApi(ctx, {
      goService,
      statusReporter,
      onAdaptersUpdated: notifyAdaptersUpdated,
      onSettingsChanged: scheduleAutoRefresh
    });
  } catch (err) {
    log('warn', `Settings page unavailable: ${err?.message ?? err}`);
  }

  if (goAdapter) {
    log('info', `Registered OpenCode Go provider "${providerId}" (v${BRAND.version}, channel: ${BRAND.channel}).`);
  } else {
    log('info', `OpenCode Go provider "${providerId}" is disabled by configuration.`);
  }

  const runStartupSync = () => {
    if (disposed) return;
    if (goAdapter) {
      void goService.init()
        .then((status) => {
          if (disposed) return;
          notifyAdaptersUpdated();
          scheduleAutoRefresh();
          if (status?.credential?.present) {
            return goService.refresh({ reason: 'startup' })
              .then(() => {
                if (!disposed) notifyAdaptersUpdated();
              });
          }
        })
        .catch((err) => {
          log('warn', `Startup init/refresh failed: ${err?.message ?? err}`);
        });
    } else if (ctx.get?.('credentials') ?? ctx.credentials) {
      void goService.syncCredential?.().catch((err) => {
        log('warn', `Credential sync failed: ${err?.message ?? err}`);
      });
    }
  };

  runStartupSync();

  if (typeof ctx.inject === 'function') {
    try {
      ctx.inject(['credentials'], () => {
        runStartupSync();
      });
    } catch {
      // 忽略不支援 inject 的測試替身
    }
  }

  if (typeof ctx.on === 'function') {
    ctx.on('dispose', () => {
      disposed = true;
      if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
      }
      goAdapter?.dispose?.();
      goService.dispose?.();
    });
  }
}

export {
  BRAND,
  OpenCodeGoAdapter,
  createGoService,
  PROVIDER,
  PROVIDER_NAME,
  GO_PROVIDER,
  GO_PROVIDER_NAME
};
