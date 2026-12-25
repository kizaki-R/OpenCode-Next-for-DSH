#!/usr/bin/env node
/**
 * OpenCode-Next v2.0.0 smoke check (pure Go, read-only).
 * Verifies module loading, config resolution, and credential presence without calling inference.
 */

import { BRAND, createGoService, OpenCodeGoAdapter } from '../lib/index.js';
import { resolveConfig } from '../lib/config.js';

const cfg = resolveConfig({});
const svc = createGoService({
  config: { ...cfg, cachePath: null, pickerPath: null, ledgerPath: null, contextPath: null, tiersPath: null, settingsPath: null },
  version: BRAND.version
});

const status = await svc.init();
const adapter = new OpenCodeGoAdapter(svc, cfg);
const models = await adapter.listModels(cfg.providerId);

console.log(JSON.stringify({
  packageName: BRAND.packageName,
  version: BRAND.version,
  channel: BRAND.channel,
  providerId: cfg.providerId,
  credentialPresent: Boolean(status.credential?.present),
  credentialSource: status.credential?.source ?? null,
  connectionState: status.connectionState,
  pickerModels: models.length
}, null, 2));

svc.dispose();
