/**
 * OpenCode Go DSH LlmAdapter 接點（Stage 2：文字串流與工具呼叫）。
 *
 * 設計界線：
 *   - 固定推論端點：`POST https://opencode.ai/inference/go/openai/v1/chat/completions`。
 *   - 使用 Bearer Personal API Key、外掛自己的 User-Agent、`redirect: 'manual'`。
 *   - `x-opencode-session` 必須來自 DSH 實際會話 ID；缺漏或無效時拒絕請求。
 *   - 僅做 Chat Completions 文字 SSE 與工具呼叫（工具名稱、分段參數、工具結果續輪、
 *     finish reason、取消與逾時），並啟用 `stream_options.include_usage`。
 *   - 不沿用免費通道的 CLI 身分標頭、Bun 請求改寫、工具別名或假工具；
 *     不自動換帳號、不跨 provider 退回；僅針對尚未吐出任何內容前的暫時性故障
 *     提供有限度 DSH host 重試，已輸出部分內容後絕不重播。
 */

import {
  DEFAULT_IMAGE_MAX_BYTES,
  DEFAULT_IMAGE_PIXEL_BUDGET,
  GO_DEFAULT_FIRST_EVENT_MS,
  GO_DEFAULT_STREAM_IDLE_MS,
  GO_PROVIDER,
  GO_PROVIDER_NAME
} from '../constants.js';
import { collectImageRefs, convertMessages, convertTools } from '../client.js';
import { toFailure } from '../failures.js';
import { resolveImageDataUrls } from '../images.js';
import { parseOpenAiSseStream } from '../stream.js';
import { resolveSafeDefaultMaxTokens, supportsGoImageInput, toGoPickerDescriptor } from './catalog.js';
import { GoClientError, postGoChatCompletions, validateGoSessionId } from './client.js';
import { redactSecret } from './credentials.js';

function analyzeActiveUserImages(dshMessages) {
  const userMessages = [];
  let activeImageBlocks = 0;
  if (Array.isArray(dshMessages)) {
    for (const msg of dshMessages) {
      if (!msg || (msg.role !== 'user' && msg.role !== 'human') || !Array.isArray(msg.content)) continue;
      userMessages.push(msg);
      for (const block of msg.content) {
        if (block && block.type === 'image' && block.offloaded !== true) {
          activeImageBlocks++;
        }
      }
    }
  }
  const refs = activeImageBlocks > 0 ? collectImageRefs(userMessages) : new Map();
  let invalidImageBlocks = 0;
  if (activeImageBlocks > 0) {
    for (const msg of userMessages) {
      for (const block of msg.content) {
        if (!block || block.type !== 'image' || block.offloaded === true) continue;
        const id = block?.attachment?.attachmentId;
        if (typeof id !== 'string' || !id || !refs.has(id)) {
          invalidImageBlocks++;
        }
      }
    }
  }
  return { activeImageBlocks, invalidImageBlocks, refs };
}

const GO_HOST_RETRY_DELAYS_MS = Object.freeze([3000, 6000, 10000]);
const GO_MAX_AUTO_RETRY_AFTER_MS = 60_000;

export const GO_SAFE_RETRY_POLICY = Object.freeze({
  mode: 'normal',
  // 僅針對未吐出任何內容前的暫時性故障（5xx／逾時／連線瞬斷／短限流）交由 DSH host
  // 安全重試最多 3 次；QUOTA 額度用盡、AUTH、INVALID_REQUEST 與已吐字後中斷絕不重試。
  maxRetries: GO_HOST_RETRY_DELAYS_MS.length,
  retryableCodes: Object.freeze([
    'SERVER',
    'TIMEOUT',
    'TRANSPORT',
    'RATE_LIMIT'
  ]),
  initialDelayMs: GO_HOST_RETRY_DELAYS_MS[0],
  maxDelayMs: GO_HOST_RETRY_DELAYS_MS.at(-1),
  jitterRatio: 0
});

/** 保留匯出供向後相容；現行 Go adapter 採用 GO_SAFE_RETRY_POLICY。 */
export const GO_NO_RETRY_POLICY = Object.freeze({
  mode: 'off',
  maxRetries: 0,
  retryableCodes: Object.freeze([]),
  initialDelayMs: 0,
  maxDelayMs: 0,
  jitterRatio: 0
});

function toDshFailure(err, activeKey = '') {
  const safeMsg = redactSecret(err?.message || 'OpenCode Go request failed.', activeKey);
  const wrapped = new Error(safeMsg);
  if (err?.status !== undefined) wrapped.status = err.status;

  if (err instanceof GoClientError) {
    let code = 'TRANSPORT';
    let retryable = false;
    if (err.category === 'invalid-key' || err.category === 'no-entitlement' || err.category === 'permission-policy') {
      code = 'AUTH';
    } else if (err.category === 'redirect-blocked' || err.category === 'invalid-destination') {
      // 安全攔截（3xx 重導向或非官方網域）絕不可落入可重試的 TRANSPORT。
      code = 'INVALID_REQUEST';
    } else if (err.category === 'invalid-request') {
      code = err.subCategory === 'model-not-eligible' ? 'MODEL_UNAVAILABLE' : 'INVALID_REQUEST';
    } else if (err.category === 'transient') {
      if (err.subCategory === 'quota-exceeded') {
        code = 'QUOTA';
      } else if (err.subCategory === 'rate-limited') {
        if (Number.isFinite(err.retryAfterMs) && err.retryAfterMs > GO_MAX_AUTO_RETRY_AFTER_MS) {
          // 超過 60 秒的長限流視為冷卻上限，避免 host 自動空轉等待。
          code = 'QUOTA';
        } else {
          code = 'RATE_LIMIT';
          retryable = true;
        }
      } else if (err.subCategory === 'timeout') {
        code = 'TIMEOUT';
        retryable = true;
      } else if (err.subCategory === 'upstream-error') {
        code = 'SERVER';
        retryable = true;
      } else {
        code = 'TRANSPORT';
        retryable = true;
      }
    } else if (err.category === 'invalid-response') {
      code = 'INVALID_REQUEST';
    }

    const failure = toFailure(wrapped, {
      code,
      status: err.status ?? undefined,
      reason: err.subCategory || err.category,
      retryable
    });
    if (Number.isFinite(err.retryAfterMs)) {
      failure.retryAfterMs = err.retryAfterMs;
    }
    return failure;
  }

  return toFailure(wrapped, {
    code: 'TRANSPORT',
    reason: 'transport',
    retryable: true
  });
}

function createGoWatchdog(firstEventMs, idleMs, callerSignal) {
  const controller = new AbortController();
  let timer = null;
  let waitingFirst = true;
  let timeoutError = null;
  let lastRealEventAt = Date.now();
  // SSE keep-alive 可延長單次等待，但仍保留總無實質輸出上限以防死掛。
  const maxSilentMs = Math.max(firstEventMs, idleMs) * 3;

  const onCallerAbort = () => controller.abort(callerSignal?.reason);
  if (callerSignal !== undefined) {
    if (callerSignal.aborted) onCallerAbort();
    else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }

  const arm = (overrideLimit = null) => {
    if (timer !== null) clearTimeout(timer);
    const limit = overrideLimit ?? (waitingFirst ? firstEventMs : idleMs);
    timer = setTimeout(() => {
      timeoutError = new Error(
        waitingFirst
          ? `OpenCode Go stream sent no first event within ${firstEventMs}ms`
          : `OpenCode Go stream was idle for ${idleMs}ms`
      );
      toFailure(timeoutError, { code: 'TIMEOUT', reason: 'timeout', status: undefined });
      controller.abort(timeoutError);
    }, Math.max(1, limit));
  };

  arm();

  return {
    signal: controller.signal,
    tick() {
      waitingFirst = false;
      lastRealEventAt = Date.now();
      arm();
    },
    touch() {
      if (timeoutError !== null || controller.signal.aborted) return;
      const elapsed = Date.now() - lastRealEventAt;
      const remaining = maxSilentMs - elapsed;
      if (remaining <= 0) return;
      const baseLimit = waitingFirst ? firstEventMs : idleMs;
      arm(Math.min(baseLimit, remaining));
    },
    timedOut: () => timeoutError !== null,
    error: () => timeoutError ?? new Error('OpenCode Go stream aborted'),
    dispose() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      callerSignal?.removeEventListener?.('abort', onCallerAbort);
    }
  };
}

async function* withGoWatchdog(source, watchdog, activeKey, body = null) {
  const iterator = source[Symbol.asyncIterator]();
  const waitAbort = () => new Promise((_, reject) => {
    if (watchdog.signal.aborted) {
      reject(watchdog.timedOut() ? watchdog.error() : (watchdog.signal.reason || new Error('Aborted')));
      return;
    }
    const onAbort = () => {
      try { body?.cancel?.().catch?.(() => {}); } catch {}
      reject(watchdog.timedOut() ? watchdog.error() : (watchdog.signal.reason || new Error('Aborted')));
    };
    watchdog.signal.addEventListener('abort', onAbort, { once: true });
    waitAbort._cleanup = () => watchdog.signal.removeEventListener('abort', onAbort);
  });

  try {
    for (;;) {
      if (watchdog.timedOut()) throw watchdog.error();
      if (watchdog.signal.aborted) throw watchdog.signal.reason || new Error('Aborted');
      const abortRace = waitAbort();
      let next;
      try {
        next = await Promise.race([iterator.next(), abortRace]);
      } finally {
        waitAbort._cleanup?.();
        waitAbort._cleanup = null;
      }
      if (next.done === true) return;
      watchdog.tick();
      yield next.value;
    }
  } catch (error) {
    if (watchdog.timedOut()) throw watchdog.error();
    if (watchdog.signal.aborted) throw error;
    if (error?.failure?.code) throw error;
    throw toFailure(
      new Error(redactSecret(error?.message || 'OpenCode Go stream interrupted.', activeKey)),
      { code: 'TRANSPORT', reason: 'transport', retryable: false }
    );
  } finally {
    waitAbort._cleanup?.();
  }
}

export class OpenCodeGoAdapter {
  #service;
  #providerId;
  #providerName;
  #config;
  #hostRetryAttempts = new Map();

  constructor(service, config = {}) {
    this.#service = service;
    this.#config = config || {};
    this.#providerId = (typeof config?.providerId === 'string' && config.providerId.trim())
      || service?.providerId?.()
      || GO_PROVIDER;
    this.#providerName = (typeof config?.providerName === 'string' && config.providerName.trim())
      || service?.providerName?.()
      || GO_PROVIDER_NAME;
  }

  providerInfo(provider) {
    return {
      id: provider || this.#providerId,
      name: this.#providerName
    };
  }

  /**
   * 僅針對未吐出任何內容前的暫時性錯誤啟用安全有限重試（最多 3 次）；
   * 已開始輸出內容後中斷、QUOTA 額度用盡、AUTH 與 INVALID_REQUEST 絕不重試。
   */
  providerRetryPolicy(_provider) {
    return GO_SAFE_RETRY_POLICY;
  }

  imageRequestPricing(_provider, _model) {
    return undefined;
  }

  #descriptorFor(provider, model) {
    const contextWindowOverride = this.#service?.getContextWindowOverride?.(model?.id) ?? null;
    return toGoPickerDescriptor(provider || this.#providerId, model, { contextWindowOverride });
  }

  /**
   * 僅列出已驗證資格且可進行文字／工具推論的 Go 模型。
   */
  async listModels(provider) {
    const models = this.#service?.getPickerModels?.() ?? [];
    const targetProvider = provider || this.#providerId;
    return models.map((m) => this.#descriptorFor(targetProvider, m));
  }

  async resolveModel(provider, modelId) {
    const status = this.#service?.getStatus?.({ includeAnalytics: false });
    if (!this.#service?.isEnabled?.()) {
      throw toFailure(new Error('OpenCode Go provider is disabled.'), {
        code: 'MODEL_UNAVAILABLE',
        reason: 'go-disabled',
        retryable: false
      });
    }
    if (status?.connectionState !== 'connected') {
      throw toFailure(new Error('OpenCode Go subscription is not verified/connected.'), {
        code: 'AUTH',
        reason: status?.connectionState || 'unconfigured',
        retryable: false
      });
    }
    const models = this.#service?.getPickerModels?.() ?? [];
    const found = models.find((m) => m.id === modelId);
    if (!found) {
      throw toFailure(new Error(`Model "${modelId}" is not available in OpenCode Go.`), {
        code: 'MODEL_UNAVAILABLE',
        reason: 'model-not-eligible',
        retryable: false
      });
    }
    return this.#descriptorFor(provider || this.#providerId, found);
  }

  async prepareCall(provider, model, signal) {
    return {
      model: await this.resolveModel(provider, model, signal),
      stream: (options) => this.stream(options)
    };
  }

  async *stream(options = {}) {
    let sessionId;
    try {
      sessionId = validateGoSessionId(options);
    } catch (err) {
      throw toDshFailure(err);
    }

    let ctx;
    try {
      ctx = await this.#service.getInferenceContext(options.model);
    } catch (err) {
      throw toDshFailure(err);
    }

    const { key, model, userAgent, fetchFn } = ctx;
    const imageSupported = supportsGoImageInput(model);
    const { activeImageBlocks, invalidImageBlocks, refs: userImageRefs } = analyzeActiveUserImages(options.messages || []);

    let imageUrls = new Map();
    if (activeImageBlocks > 0) {
      if (!imageSupported) {
        throw toFailure(
          new Error(`Model "${model.id}" on OpenCode Go does not support image input in this plugin; image request was rejected without falling back to text-only.`),
          {
            code: 'INVALID_REQUEST',
            reason: 'image-unsupported',
            retryable: false
          }
        );
      }

      if (invalidImageBlocks > 0 || userImageRefs.size === 0) {
        throw toFailure(
          new Error(`Attached image for OpenCode Go model "${model.id}" is missing a valid attachment reference; refusing to send text without the image.`),
          {
            code: 'INVALID_REQUEST',
            reason: 'image-invalid',
            retryable: false
          }
        );
      }

      const attachments = this.#config.resolveAttachments?.();
      if (!attachments) {
        throw toFailure(
          new Error(`OpenCode Go image input requires DSH attachments service for model "${model.id}"; refusing to silently drop attached image.`),
          {
            code: 'INVALID_REQUEST',
            reason: 'attachments-unavailable',
            retryable: false
          }
        );
      }

      imageUrls = await resolveImageDataUrls(userImageRefs, {
        attachments,
        pixelBudget: this.#pixelBudget(),
        maxBytes: this.#maxImageBytes(),
        signal: options.signal
      });

      for (const attachmentId of userImageRefs.keys()) {
        const resolvedUrl = imageUrls.get(attachmentId);
        if (typeof resolvedUrl !== 'string' || !resolvedUrl.toLowerCase().startsWith('data:image/')) {
          throw toFailure(
            new Error(`Could not read attached image (${attachmentId}) for OpenCode Go model "${model.id}"; refusing to send text without the image.`),
            {
              code: 'INVALID_REQUEST',
              reason: 'image-unreadable',
              retryable: false
            }
          );
        }
      }
    }

    const userTools = convertTools(options.tools);
    const hasUserTools = Array.isArray(userTools) && userTools.length > 0;
    const messages = convertMessages(options.messages || [], {
      system: options.system,
      imageUrls,
      imageSupported
    });

    const effectiveContext = this.#service?.getContextWindowOverride?.(model.id) ?? model.limit.context;
    const requestedMaxTokens = Number.isSafeInteger(options.maxTokens) && options.maxTokens > 0
      ? (effectiveContext > 1 && options.maxTokens >= effectiveContext
          ? resolveSafeDefaultMaxTokens(options.maxTokens, effectiveContext)
          : options.maxTokens)
      : null;

    const bodyPayload = {
      model: model.id,
      messages,
      stream: true,
      stream_options: { include_usage: true },
      ...(requestedMaxTokens !== null
        ? { max_completion_tokens: requestedMaxTokens }
        : {}),
      ...(hasUserTools ? { tools: userTools } : {}),
      ...(options.temperature !== undefined ? { temperature: options.temperature } : {}),
      ...(Array.isArray(options.stop) && options.stop.length > 0 ? { stop: options.stop } : {})
    };

    const watchdog = createGoWatchdog(this.#firstEventMs(), this.#idleMs(), options.signal);
    const retryKey = `${sessionId}:${model.id}`;
    const startedAt = Date.now();
    for (const [k, state] of this.#hostRetryAttempts) {
      if (startedAt - state.updatedAt > 30 * 60 * 1000) this.#hostRetryAttempts.delete(k);
    }
    let emitted = false;
    let lastUsage = null;

    try {
      const res = await postGoChatCompletions({
        key,
        sessionId,
        payload: bodyPayload,
        fetchFn,
        signal: watchdog.signal,
        userAgent
      });

      const stream = withGoWatchdog(
        parseOpenAiSseStream(res.body, {
          includeGoBilling: true,
          onActivity: () => watchdog.touch()
        }),
        watchdog,
        key,
        res.body
      );

      for await (const chunk of stream) {
        if (chunk.type === 'usage') {
          lastUsage = chunk.usage;
          this.#service?.noteBilling?.(chunk.usage);
        }
        emitted = true;
        yield chunk;
      }
      this.#hostRetryAttempts.delete(retryKey);
      this.#service?.recordInference?.({
        modelId: model.id,
        ts: Date.now(),
        ok: true,
        durationMs: Math.max(0, Date.now() - startedAt),
        usage: lastUsage
      });
    } catch (err) {
      const failureErr = watchdog.timedOut()
        ? watchdog.error()
        : (options.signal?.aborted
            ? err
            : (err?.failure?.code ? err : toDshFailure(err, key)));

      if (!options.signal?.aborted) {
        this.#service?.recordInference?.({
          modelId: model.id,
          ts: Date.now(),
          ok: false,
          errorCode: failureErr?.failure?.code || failureErr?.code || 'UNKNOWN',
          durationMs: Math.max(0, Date.now() - startedAt),
          usage: lastUsage
        });
      }

      if (emitted) {
        this.#hostRetryAttempts.delete(retryKey);
        // 已交付任何回答內容後絕不允許 host 重試重播，避免把兩段答案拼接在一起。
        if (failureErr?.failure?.code && GO_SAFE_RETRY_POLICY.retryableCodes.includes(failureErr.failure.code)) {
          delete failureErr.failure;
          delete failureErr.code;
          delete failureErr.reason;
        }
        throw failureErr;
      }

      if (options.signal?.aborted) {
        this.#hostRetryAttempts.delete(retryKey);
        throw failureErr;
      }

      if (failureErr?.failure?.code && GO_SAFE_RETRY_POLICY.retryableCodes.includes(failureErr.failure.code)) {
        const state = this.#hostRetryAttempts.get(retryKey) ?? { count: 0, updatedAt: Date.now() };
        if (state.count < GO_HOST_RETRY_DELAYS_MS.length) {
          const baseDelay = GO_HOST_RETRY_DELAYS_MS[state.count];
          failureErr.failure.providerRetryAfterMs = Number.isFinite(failureErr.retryAfterMs)
            ? Math.max(baseDelay, failureErr.retryAfterMs)
            : baseDelay;
          this.#hostRetryAttempts.set(retryKey, { count: state.count + 1, updatedAt: Date.now() });
        } else {
          this.#hostRetryAttempts.delete(retryKey);
        }
        throw failureErr;
      }

      this.#hostRetryAttempts.delete(retryKey);
      throw failureErr;
    } finally {
      watchdog.dispose();
    }
  }

  #idleMs() {
    const configured = Number(this.#config.streamIdleTimeoutMs);
    return Number.isFinite(configured) && configured > 0 ? configured : GO_DEFAULT_STREAM_IDLE_MS;
  }

  #firstEventMs() {
    const configured = Number(this.#config.firstEventTimeoutMs);
    if (Number.isFinite(configured) && configured > 0) return configured;
    return Math.max(GO_DEFAULT_FIRST_EVENT_MS, this.#idleMs());
  }

  #pixelBudget() {
    const configured = Number(this.#config.imagePixelBudget);
    return Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_IMAGE_PIXEL_BUDGET;
  }

  #maxImageBytes() {
    const configured = Number(this.#config.imageMaxBytes);
    return Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_IMAGE_MAX_BYTES;
  }

  /**
   * 僅作 adapter 層介面保留；共用的 Go service 只由外掛卸載路徑釋放。
   */
  dispose() {}
}
