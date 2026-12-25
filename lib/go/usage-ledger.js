/**
 * OpenCode Go 本機用量快照與各模型統計帳本。
 *
 * 安全界線：
 *   - 絕不儲存對話內容、prompt、回覆文字、sessionId 原文或任何 API Key。
 *   - 僅記錄時間戳、/usage 視窗百分比、模型 ID、token 桶位、上游 cost（若有）、
 *     請求延遲與錯誤代碼類別。
 *   - 採用原子寫入（tmp + rename）與保留上限，避免行程中斷毀檔或檔案無限膨脹。
 */

import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { resolveStateFilePath } from '../brand.js';

export const WINDOW_DURATIONS_MS = Object.freeze({
  rolling: 5 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000
});

const MAX_SNAPSHOTS = 720;
const MAX_DAYS = 90;
const MAX_RECENT_EVENTS = 50;
const SNAPSHOT_DEDUPE_MS = 60_000;

export function defaultUsageLedgerPath() {
  return resolveStateFilePath('ledger');
}

function toDayKey(ts = Date.now()) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toTimestampMs(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 1e12 ? value : value * 1000;
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function finiteNonNeg(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

function roundTo(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function emptyModelBucket() {
  return {
    calls: 0,
    errors: 0,
    inputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 0,
    reasoningTokens: 0,
    totalTokens: 0,
    cost: 0,
    costCount: 0,
    latencyMsSum: 0,
    latencyCount: 0
  };
}

function emptyState() {
  return {
    version: 1,
    snapshots: [],
    dailyModels: {},
    recentEvents: []
  };
}

function normalizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || !Number.isFinite(raw.ts)) return null;
  const rolling = typeof raw.rolling === 'number' && Number.isFinite(raw.rolling) ? raw.rolling : null;
  const weekly = typeof raw.weekly === 'number' && Number.isFinite(raw.weekly) ? raw.weekly : null;
  const monthly = typeof raw.monthly === 'number' && Number.isFinite(raw.monthly) ? raw.monthly : null;
  if (rolling === null && weekly === null && monthly === null) return null;
  return {
    ts: raw.ts,
    rolling,
    weekly,
    monthly,
    rollingReset: toTimestampMs(raw.rollingReset),
    weeklyReset: toTimestampMs(raw.weeklyReset),
    monthlyReset: toTimestampMs(raw.monthlyReset)
  };
}

/**
 * 計算單一配額視窗的消耗速率與重置前推估進度。
 */
export function computeWindowProjection(snapshots, windowKey, currentWindow, now = Date.now()) {
  const durationMs = WINDOW_DURATIONS_MS[windowKey] ?? null;
  if (!currentWindow || typeof currentWindow.percent !== 'number' || !Number.isFinite(currentWindow.percent)) {
    return {
      available: false,
      percent: null,
      remainingPercent: null,
      resetsAt: null,
      remainingMs: null,
      elapsedPercent: null,
      ratePerHour: null,
      projectedEndPercent: null,
      etaToLimitMs: null,
      willExceedBeforeReset: false,
      paceStatus: 'unknown',
      method: 'none'
    };
  }

  const percent = Math.max(0, currentWindow.percent);
  const remainingPercent = Math.max(0, roundTo(100 - percent, 2));
  const resetsAt = toTimestampMs(currentWindow.resetsAt);
  const remainingMs = resetsAt !== null ? Math.max(0, resetsAt - now) : null;
  const windowStart = resetsAt !== null && durationMs ? resetsAt - durationMs : null;
  const elapsedMs = windowStart !== null ? Math.max(0, Math.min(durationMs, now - windowStart)) : null;
  const elapsedPercent = elapsedMs !== null && durationMs ? roundTo((elapsedMs / durationMs) * 100, 1) : null;

  let ratePerHour = null;
  let method = 'none';

  // 優先使用當前視窗內的有效快照斜率（並略過發生重置下降之前的舊點）
  if (Array.isArray(snapshots) && snapshots.length >= 2) {
    const relevant = [];
    for (const snap of snapshots) {
      if (!snap || typeof snap[windowKey] !== 'number' || !Number.isFinite(snap[windowKey])) continue;
      if (snap.ts > now + 60_000) continue;
      if (windowStart !== null && snap.ts < windowStart) continue;
      relevant.push({ ts: snap.ts, pct: snap[windowKey] });
    }
    relevant.sort((a, b) => a.ts - b.ts);

    let startIdx = 0;
    for (let i = 1; i < relevant.length; i++) {
      if (relevant[i].pct + 2 < relevant[i - 1].pct) {
        startIdx = i;
      }
    }
    const segment = relevant.slice(startIdx);
    const first = segment[0];
    const last = segment[segment.length - 1];
    if (first && last) {
      const dtMs = last.ts - first.ts;
      const dPct = last.pct - first.pct;
      if (dtMs >= 60_000 && dPct >= 0) {
        ratePerHour = dPct / (dtMs / 3_600_000);
        method = 'snapshots';
      }
    }
  }

  // 快照不足時，若視窗已過超過 5 分鐘且有使用量，退回使用視窗經過時間估算平均速率
  if (ratePerHour === null && elapsedMs !== null && elapsedMs >= 5 * 60_000 && percent > 0) {
    ratePerHour = percent / (elapsedMs / 3_600_000);
    method = 'elapsed';
  }

  let projectedEndPercent = null;
  let etaToLimitMs = null;
  let willExceedBeforeReset = false;

  if (ratePerHour !== null && ratePerHour > 0) {
    if (remainingMs !== null) {
      projectedEndPercent = roundTo(percent + ratePerHour * (remainingMs / 3_600_000), 1);
    }
    if (percent < 100) {
      etaToLimitMs = Math.round(((100 - percent) / ratePerHour) * 3_600_000);
      if (remainingMs !== null && etaToLimitMs < remainingMs) {
        willExceedBeforeReset = true;
      }
    } else {
      etaToLimitMs = 0;
      willExceedBeforeReset = true;
    }
  } else if (ratePerHour === 0 && remainingMs !== null) {
    projectedEndPercent = roundTo(percent, 1);
  }

  let paceStatus = 'ok';
  if (percent >= 90 || (willExceedBeforeReset && etaToLimitMs !== null && etaToLimitMs <= 30 * 60_000)) {
    paceStatus = 'critical';
  } else if (percent >= 70 || willExceedBeforeReset || (projectedEndPercent !== null && projectedEndPercent >= 85)) {
    paceStatus = 'warn';
  }

  return {
    available: true,
    percent: roundTo(percent, 2),
    remainingPercent,
    resetsAt,
    remainingMs,
    elapsedPercent,
    ratePerHour: ratePerHour !== null ? roundTo(ratePerHour, 2) : null,
    projectedEndPercent,
    etaToLimitMs,
    willExceedBeforeReset,
    paceStatus,
    method
  };
}

function finalizeModelStats(id, bucket) {
  const promptTotal = bucket.inputTokens + bucket.cacheReadTokens + bucket.cacheWriteTokens;
  const okCount = Math.max(0, bucket.calls - bucket.errors);
  return {
    modelId: id,
    calls: bucket.calls,
    errors: bucket.errors,
    successRate: bucket.calls > 0 ? roundTo((okCount / bucket.calls) * 100, 1) : 100,
    inputTokens: bucket.inputTokens,
    cacheReadTokens: bucket.cacheReadTokens,
    cacheWriteTokens: bucket.cacheWriteTokens,
    outputTokens: bucket.outputTokens,
    reasoningTokens: bucket.reasoningTokens,
    totalTokens: bucket.totalTokens,
    cacheHitRate: promptTotal > 0 ? roundTo((bucket.cacheReadTokens / promptTotal) * 100, 1) : 0,
    cost: bucket.costCount > 0 ? roundTo(bucket.cost, 6) : null,
    costCount: bucket.costCount,
    avgLatencyMs: bucket.latencyCount > 0 ? Math.round(bucket.latencyMsSum / bucket.latencyCount) : null
  };
}

export class GoUsageLedger {
  #path;
  #state = emptyState();
  #loaded = false;

  constructor({ path: filePath } = {}) {
    this.#path = filePath === undefined ? defaultUsageLedgerPath() : filePath;
  }

  get path() {
    return this.#path;
  }

  #load() {
    if (this.#loaded) return;
    this.#loaded = true;
    if (!this.#path) return;
    try {
      if (!fs.existsSync(this.#path)) return;
      const text = fs.readFileSync(this.#path, 'utf8').replace(/^\uFEFF/, '');
      const parsed = JSON.parse(text);
      if (!parsed || parsed.version !== 1) return;
      const snapshots = Array.isArray(parsed.snapshots)
        ? parsed.snapshots.map(normalizeSnapshot).filter(Boolean).slice(-MAX_SNAPSHOTS)
        : [];
      const dailyModels = parsed.dailyModels && typeof parsed.dailyModels === 'object' && !Array.isArray(parsed.dailyModels)
        ? parsed.dailyModels
        : {};
      const recentEvents = Array.isArray(parsed.recentEvents)
        ? parsed.recentEvents.slice(-MAX_RECENT_EVENTS)
        : [];
      this.#state = { version: 1, snapshots, dailyModels, recentEvents };
    } catch {
      this.#state = emptyState();
    }
  }

  #prune() {
    if (this.#state.snapshots.length > MAX_SNAPSHOTS) {
      this.#state.snapshots = this.#state.snapshots.slice(-MAX_SNAPSHOTS);
    }
    const dayKeys = Object.keys(this.#state.dailyModels).sort();
    if (dayKeys.length > MAX_DAYS) {
      for (const oldKey of dayKeys.slice(0, dayKeys.length - MAX_DAYS)) {
        delete this.#state.dailyModels[oldKey];
      }
    }
    if (this.#state.recentEvents.length > MAX_RECENT_EVENTS) {
      this.#state.recentEvents = this.#state.recentEvents.slice(-MAX_RECENT_EVENTS);
    }
  }

  #persist() {
    if (!this.#path) return false;
    try {
      const dir = path.dirname(this.#path);
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const tmp = `${this.#path}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`;
      try {
        fs.writeFileSync(tmp, JSON.stringify(this.#state), { encoding: 'utf8', mode: 0o600 });
        fs.renameSync(tmp, this.#path);
      } finally {
        try {
          if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
        } catch {}
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 記錄一次上游 `/usage` 配額視窗快照。
   */
  recordSnapshot(usagePayload, ts = Date.now()) {
    this.#load();
    const windows = usagePayload?.windows;
    if (!windows || typeof windows !== 'object') return false;
    const entry = normalizeSnapshot({
      ts,
      rolling: windows.rolling?.percent,
      weekly: windows.weekly?.percent,
      monthly: windows.monthly?.percent,
      rollingReset: windows.rolling?.resetsAt,
      weeklyReset: windows.weekly?.resetsAt,
      monthlyReset: windows.monthly?.resetsAt
    });
    if (!entry) return false;

    const prev = this.#state.snapshots.at(-1);
    if (
      prev
      && Math.abs(entry.ts - prev.ts) < SNAPSHOT_DEDUPE_MS
      && prev.rolling === entry.rolling
      && prev.weekly === entry.weekly
      && prev.monthly === entry.monthly
    ) {
      prev.ts = entry.ts;
      prev.rollingReset = entry.rollingReset;
      prev.weeklyReset = entry.weeklyReset;
      prev.monthlyReset = entry.monthlyReset;
    } else {
      this.#state.snapshots.push(entry);
    }
    this.#prune();
    this.#persist();
    return true;
  }

  /**
   * 記錄一次 Go 推論呼叫的統計摘要（不含任何訊息內容或憑證）。
   */
  recordRequest({
    modelId,
    ts = Date.now(),
    ok = true,
    errorCode = null,
    durationMs = null,
    usage = null
  } = {}) {
    this.#load();
    const id = typeof modelId === 'string' ? modelId.trim() : '';
    if (!id) return false;

    const dayKey = toDayKey(ts);
    if (!this.#state.dailyModels[dayKey] || typeof this.#state.dailyModels[dayKey] !== 'object') {
      this.#state.dailyModels[dayKey] = {};
    }
    const dayMap = this.#state.dailyModels[dayKey];
    const bucket = dayMap[id] ?? emptyModelBucket();
    bucket.calls += 1;
    if (!ok) bucket.errors += 1;

    const inputTokens = finiteNonNeg(usage?.inputTokens);
    const cacheReadTokens = finiteNonNeg(usage?.cacheReadTokens);
    const cacheWriteTokens = finiteNonNeg(usage?.cacheWriteTokens);
    const outputTokens = finiteNonNeg(usage?.outputTokens);
    const reasoningTokens = finiteNonNeg(usage?.reasoningTokens);
    const totalTokens = finiteNonNeg(usage?.totalTokens)
      || (inputTokens + cacheReadTokens + cacheWriteTokens + outputTokens);

    bucket.inputTokens += inputTokens;
    bucket.cacheReadTokens += cacheReadTokens;
    bucket.cacheWriteTokens += cacheWriteTokens;
    bucket.outputTokens += outputTokens;
    bucket.reasoningTokens += reasoningTokens;
    bucket.totalTokens += totalTokens;

    const hasCost = typeof usage?.cost === 'number' && Number.isFinite(usage.cost) && usage.cost >= 0;
    if (hasCost) {
      bucket.cost += usage.cost;
      bucket.costCount += 1;
    }

    const dur = typeof durationMs === 'number' && Number.isFinite(durationMs) && durationMs >= 0
      ? Math.round(durationMs)
      : null;
    if (dur !== null) {
      bucket.latencyMsSum += dur;
      bucket.latencyCount += 1;
    }

    dayMap[id] = bucket;

    const billingSource = typeof usage?.opencode?.billing_source === 'string'
      ? usage.opencode.billing_source
      : null;
    this.#state.recentEvents.push({
      ts,
      modelId: id,
      ok: Boolean(ok),
      errorCode: ok ? null : (typeof errorCode === 'string' ? errorCode : 'UNKNOWN'),
      durationMs: dur,
      totalTokens,
      cost: hasCost ? roundTo(usage.cost, 6) : null,
      billingSource
    });

    this.#prune();
    this.#persist();
    return true;
  }

  getAnalytics({ range = '7d', currentUsage = null, now = Date.now() } = {}) {
    this.#load();
    const todayKey = toDayKey(now);
    const dayKeys = Object.keys(this.#state.dailyModels).sort();

    let minDayKey = null;
    if (range === 'today') {
      minDayKey = todayKey;
    } else if (range === '7d') {
      minDayKey = toDayKey(now - 6 * 24 * 60 * 60 * 1000);
    } else if (range === '30d') {
      minDayKey = toDayKey(now - 29 * 24 * 60 * 60 * 1000);
    }

    const totalBucket = emptyModelBucket();
    const modelMap = new Map();
    const daily = [];

    for (const dayKey of dayKeys) {
      if (minDayKey && dayKey < minDayKey) continue;
      const dayModels = this.#state.dailyModels[dayKey];
      if (!dayModels || typeof dayModels !== 'object') continue;
      const dayAgg = emptyModelBucket();
      const dayModelBuckets = [];
      for (const [modelId, raw] of Object.entries(dayModels)) {
        if (!raw || typeof raw !== 'object') continue;
        const mBucket = modelMap.get(modelId) ?? emptyModelBucket();
        const dmBucket = emptyModelBucket();
        for (const field of [
          'calls', 'errors', 'inputTokens', 'cacheReadTokens', 'cacheWriteTokens',
          'outputTokens', 'reasoningTokens', 'totalTokens', 'cost', 'costCount',
          'latencyMsSum', 'latencyCount'
        ]) {
          const val = finiteNonNeg(raw[field]);
          mBucket[field] += val;
          totalBucket[field] += val;
          dayAgg[field] += val;
          dmBucket[field] += val;
        }
        modelMap.set(modelId, mBucket);
        const stats = finalizeModelStats(modelId, dmBucket);
        dayModelBuckets.push({
          modelId: stats.modelId,
          calls: stats.calls,
          errors: stats.errors,
          totalTokens: stats.totalTokens,
          inputTokens: stats.inputTokens,
          cacheReadTokens: stats.cacheReadTokens,
          cacheWriteTokens: stats.cacheWriteTokens,
          outputTokens: stats.outputTokens,
          cacheHitRate: stats.cacheHitRate,
          cost: stats.cost
        });
      }
      dayModelBuckets.sort((a, b) => b.totalTokens - a.totalTokens || b.calls - a.calls);
      daily.push({
        day: dayKey,
        calls: dayAgg.calls,
        errors: dayAgg.errors,
        inputTokens: dayAgg.inputTokens,
        cacheReadTokens: dayAgg.cacheReadTokens,
        cacheWriteTokens: dayAgg.cacheWriteTokens,
        outputTokens: dayAgg.outputTokens,
        reasoningTokens: dayAgg.reasoningTokens,
        totalTokens: dayAgg.totalTokens,
        cost: dayAgg.costCount > 0 ? roundTo(dayAgg.cost, 6) : null,
        models: dayModelBuckets
      });
    }

    const models = [...modelMap.entries()]
      .map(([id, b]) => finalizeModelStats(id, b))
      .sort((a, b) => b.totalTokens - a.totalTokens || b.calls - a.calls);

    const promptTotal = totalBucket.inputTokens + totalBucket.cacheReadTokens + totalBucket.cacheWriteTokens;
    const okCount = Math.max(0, totalBucket.calls - totalBucket.errors);

    const windows = currentUsage?.windows ?? null;
    const projections = {
      rolling: computeWindowProjection(this.#state.snapshots, 'rolling', windows?.rolling ?? null, now),
      weekly: computeWindowProjection(this.#state.snapshots, 'weekly', windows?.weekly ?? null, now),
      monthly: computeWindowProjection(this.#state.snapshots, 'monthly', windows?.monthly ?? null, now)
    };

    return {
      range: ['today', '7d', '30d', 'all'].includes(range) ? range : '7d',
      updatedAt: now,
      totals: {
        calls: totalBucket.calls,
        errors: totalBucket.errors,
        successRate: totalBucket.calls > 0 ? roundTo((okCount / totalBucket.calls) * 100, 1) : 100,
        inputTokens: totalBucket.inputTokens,
        cacheReadTokens: totalBucket.cacheReadTokens,
        cacheWriteTokens: totalBucket.cacheWriteTokens,
        outputTokens: totalBucket.outputTokens,
        reasoningTokens: totalBucket.reasoningTokens,
        totalTokens: totalBucket.totalTokens,
        cacheHitRate: promptTotal > 0 ? roundTo((totalBucket.cacheReadTokens / promptTotal) * 100, 1) : 0,
        cost: totalBucket.costCount > 0 ? roundTo(totalBucket.cost, 6) : null,
        hasCost: totalBucket.costCount > 0,
        avgLatencyMs: totalBucket.latencyCount > 0
          ? Math.round(totalBucket.latencyMsSum / totalBucket.latencyCount)
          : null
      },
      models,
      daily,
      projections,
      snapshots: this.#state.snapshots.slice(-360),
      recentEvents: [...this.#state.recentEvents].reverse().slice(0, MAX_RECENT_EVENTS),
      snapshotCount: this.#state.snapshots.length,
      dayCount: dayKeys.length
    };
  }

  /**
   * 取得所有模型跨全部日期的簡要累計（供模型清單展開檢視）。
   */
  getAllTimeModelSummaries() {
    this.#load();
    const modelMap = new Map();
    for (const dayModels of Object.values(this.#state.dailyModels)) {
      if (!dayModels || typeof dayModels !== 'object') continue;
      for (const [modelId, raw] of Object.entries(dayModels)) {
        if (!raw || typeof raw !== 'object') continue;
        const mBucket = modelMap.get(modelId) ?? emptyModelBucket();
        for (const field of [
          'calls', 'errors', 'inputTokens', 'cacheReadTokens', 'cacheWriteTokens',
          'outputTokens', 'reasoningTokens', 'totalTokens', 'cost', 'costCount',
          'latencyMsSum', 'latencyCount'
        ]) {
          mBucket[field] += finiteNonNeg(raw[field]);
        }
        modelMap.set(modelId, mBucket);
      }
    }
    const out = {};
    for (const [id, b] of modelMap.entries()) {
      out[id] = finalizeModelStats(id, b);
    }
    return out;
  }

  exportData() {
    this.#load();
    return structuredClone(this.#state);
  }

  clear() {
    this.#state = emptyState();
    this.#loaded = true;
    this.#persist();
    return true;
  }
}
