/**
 * DSH 錯誤快照包裝工具。
 *
 * `normalizeLlmFailure` 只信任 `.failure` 且要求 `.failure.code === .code`；
 * 單純在 Error 上寫 `.code` 會被核銷成 `UNKNOWN`。這裡統一設定兩者。
 */

export function toFailure(error, classified = {}) {
  const target = error instanceof Error ? error : new Error(String(error));
  const code = classified.code || 'TRANSPORT';
  target.code = code;
  if (classified.status !== undefined) target.status = classified.status;
  if (classified.reason !== undefined) target.reason = classified.reason;
  target.failure = {
    message: target.message,
    code,
    ...(Number.isInteger(classified.status) ? { status: classified.status } : {})
  };
  if (classified.hint !== undefined && !target.message.includes(classified.hint)) {
    target.message = `${target.message}（${classified.hint}）`;
    target.failure.message = target.message;
  }
  return target;
}
