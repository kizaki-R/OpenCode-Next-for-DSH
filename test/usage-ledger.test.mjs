import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { computeWindowProjection, GoUsageLedger, WINDOW_DURATIONS_MS } from '../lib/go/usage-ledger.js';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocn-ledger-'));
const ledgerPath = path.join(tmpDir, 'ledger.json');

try {
  const now = Date.parse('2026-12-22T12:00:00Z');
  const rollingReset = now + 2 * 60 * 60 * 1000; // 2h remaining of 5h window

  // 1. Projection from snapshots
  const snaps = [
    { ts: now - 2 * 60 * 60 * 1000, rolling: 20 },
    { ts: now - 1 * 60 * 60 * 1000, rolling: 40 },
    { ts: now, rolling: 60 }
  ];
  const proj = computeWindowProjection(snaps, 'rolling', { percent: 60, resetsAt: rollingReset }, now);
  assert.equal(proj.available, true);
  assert.equal(proj.method, 'snapshots');
  assert.equal(proj.ratePerHour, 20);
  assert.equal(proj.remainingPercent, 40);
  assert.equal(proj.projectedEndPercent, 100);
  assert.equal(proj.paceStatus, 'warn');

  // 2. Projection handles quota reset dip (does not produce negative rate)
  const resetSnaps = [
    { ts: now - 3 * 60 * 60 * 1000, rolling: 92 },
    { ts: now - 1 * 60 * 60 * 1000, rolling: 5 },
    { ts: now, rolling: 15 }
  ];
  const resetProj = computeWindowProjection(resetSnaps, 'rolling', { percent: 15, resetsAt: rollingReset }, now);
  assert.equal(resetProj.ratePerHour, 10);
  assert.equal(resetProj.paceStatus, 'ok');

  // 3. Projection falls back to elapsed average when snapshots are insufficient
  const elapsedProj = computeWindowProjection(
    [],
    'weekly',
    { percent: 50, resetsAt: now + WINDOW_DURATIONS_MS.weekly / 2 },
    now
  );
  assert.equal(elapsedProj.method, 'elapsed');
  assert.equal(elapsedProj.projectedEndPercent, 100);

  // 4. Ledger persistence, deduplication, and per-model aggregation
  const ledger = new GoUsageLedger({ path: ledgerPath });
  ledger.recordSnapshot({
    windows: {
      rolling: { status: 'ok', percent: 25, resetsAt: rollingReset },
      weekly: { status: 'ok', percent: 40, resetsAt: now + WINDOW_DURATIONS_MS.weekly / 2 },
      monthly: { status: 'ok', percent: 10, resetsAt: now + WINDOW_DURATIONS_MS.monthly / 2 }
    }
  }, now - 10_000);

  // Dedupe identical snapshot within 60s
  ledger.recordSnapshot({
    windows: {
      rolling: { status: 'ok', percent: 25, resetsAt: rollingReset },
      weekly: { status: 'ok', percent: 40, resetsAt: now + WINDOW_DURATIONS_MS.weekly / 2 },
      monthly: { status: 'ok', percent: 10, resetsAt: now + WINDOW_DURATIONS_MS.monthly / 2 }
    }
  }, now);
  assert.equal(ledger.exportData().snapshots.length, 1);

  // Record model requests
  ledger.recordRequest({
    modelId: 'glm-5',
    ts: now,
    ok: true,
    durationMs: 1200,
    usage: {
      inputTokens: 1000,
      cacheReadTokens: 3000,
      cacheWriteTokens: 0,
      outputTokens: 500,
      reasoningTokens: 200,
      totalTokens: 4500,
      cost: 0.015,
      opencode: { billing_source: 'go' }
    }
  });
  ledger.recordRequest({
    modelId: 'glm-5',
    ts: now,
    ok: false,
    errorCode: 'TIMEOUT',
    durationMs: 5000,
    usage: null
  });
  ledger.recordRequest({
    modelId: 'deepseek-v4',
    ts: now - 3 * 24 * 60 * 60 * 1000,
    ok: true,
    durationMs: 800,
    usage: {
      inputTokens: 2000,
      outputTokens: 400,
      totalTokens: 2400,
      cost: 0.005
    }
  });

  // Verify daily per-model breakdown exists and is sorted by totalTokens desc
  ledger.recordRequest({
    modelId: 'hy4-flash',
    ts: now,
    ok: true,
    durationMs: 600,
    usage: {
      inputTokens: 100,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 50,
      totalTokens: 150,
      cost: 0.001
    }
  });

  // Ensure reload from disk preserves everything
  const reloaded = new GoUsageLedger({ path: ledgerPath });
  const a7 = reloaded.getAnalytics({
    range: '7d',
    currentUsage: { windows: { rolling: { percent: 25, resetsAt: rollingReset } } },
    now
  });
  assert.equal(a7.totals.calls, 4);
  assert.equal(a7.totals.errors, 1);
  assert.equal(a7.totals.totalTokens, 7050);
  assert.equal(a7.totals.cost, 0.021);
  assert.equal(a7.models.length, 3);
  assert.equal(a7.models[0].modelId, 'glm-5');
  assert.equal(a7.models[0].cacheHitRate, 75);
  assert.equal(a7.models[0].successRate, 50);
  assert.equal(a7.recentEvents.length, 4);

  assert.equal(a7.daily.length, 2);
  const latestDay = a7.daily[a7.daily.length - 1];
  assert.ok(Array.isArray(latestDay.models), 'daily entry must include models array');
  assert.equal(latestDay.models.length, 2);
  assert.equal(latestDay.models[0].modelId, 'glm-5');
  assert.equal(latestDay.models[0].totalTokens, 4500);
  assert.equal(latestDay.models[0].calls, 2);
  assert.equal(latestDay.models[0].errors, 1);
  assert.equal(latestDay.models[0].inputTokens, 1000);
  assert.equal(latestDay.models[0].cacheReadTokens, 3000);
  assert.equal(latestDay.models[0].cacheWriteTokens, 0);
  assert.equal(latestDay.models[0].outputTokens, 500);
  assert.equal(latestDay.models[0].cacheHitRate, 75);
  assert.equal(latestDay.models[0].cost, 0.015);
  assert.equal(latestDay.models[1].modelId, 'hy4-flash');
  assert.equal(latestDay.models[1].totalTokens, 150);

  const aToday = reloaded.getAnalytics({ range: 'today', now });
  assert.equal(aToday.totals.calls, 3);
  assert.equal(aToday.models.length, 2);

  // Ensure no secrets/prompts stored
  const rawJson = fs.readFileSync(ledgerPath, 'utf8');
  assert.ok(!rawJson.includes('sessionId'));
  assert.ok(!rawJson.includes('apiKey'));

  reloaded.clear();
  assert.equal(reloaded.getAnalytics({ range: 'all', now }).totals.calls, 0);

  console.log('PASS usage-ledger.test.mjs');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
