/**
 * OpenCode-Next v2.0.0 狀態頁資料組裝器（純 Go）。
 * 絕不回傳任何明文 API Key。
 */

import { BRAND } from './brand.js';
import { OPENCODE_GO_CONSOLE_URL } from './constants.js';
import { ALLOWED_REFRESH_MINUTES } from './go/settings-store.js';

export function createStatusReporter({ goService, config = {} } = {}) {
  return ({ range = '7d' } = {}) => {
    const safeRange = ['today', '7d', '30d', 'all'].includes(range) ? range : '7d';
    const go = goService.getStatus({ range: safeRange, includeAnalytics: true });
    return {
      version: BRAND.version,
      channel: BRAND.channel,
      isDev: BRAND.isDev,
      pluginId: BRAND.pluginId,
      navLabel: BRAND.navLabel,
      apiPrefix: BRAND.apiPrefix,
      providerId: go.providerId || config.providerId || BRAND.providerId,
      providerName: go.providerName || config.providerName || BRAND.providerName,
      consoleUrl: OPENCODE_GO_CONSOLE_URL,
      generatedAt: Date.now(),
      timeouts: {
        firstEventTimeoutMs: config.firstEventTimeoutMs,
        streamIdleTimeoutMs: config.streamIdleTimeoutMs
      },
      retryPolicy: {
        maxRetries: 3,
        delaysMs: [3000, 6000, 10000],
        maxAutoRetryAfterMs: 60000
      },
      allowedRefreshMinutes: [...ALLOWED_REFRESH_MINUTES],
      go
    };
  };
}
