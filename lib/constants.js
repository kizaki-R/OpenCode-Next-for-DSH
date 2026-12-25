import { BRAND } from './brand.js';

export const PROVIDER = BRAND.providerId;
export const PROVIDER_NAME = BRAND.providerName;

export const GO_PROVIDER = BRAND.providerId;
export const GO_PROVIDER_NAME = BRAND.providerName;
export const GO_CREDENTIAL_ENV_VAR = 'OPENCODE_GO_API_KEY';

export const OPENCODE_GO_ORIGIN = 'https://opencode.ai';
export const OPENCODE_GO_CONSOLE_URL = 'https://opencode.ai/console';
export const OPENCODE_GO_USAGE_URL = 'https://opencode.ai/inference/go/v1/usage';
export const OPENCODE_GO_MODELS_URL = 'https://opencode.ai/inference/go/v1/models';
export const OPENCODE_GO_CHAT_URL = 'https://opencode.ai/inference/go/openai/v1/chat/completions';

export const GO_REQUEST_TIMEOUT_MS = 15000;
export const GO_DEFAULT_FIRST_EVENT_MS = 180000;
export const GO_DEFAULT_STREAM_IDLE_MS = 120000;
export const GO_DEFAULT_AUTO_REFRESH_MINUTES = 15;

/**
 * 送出請求時的圖片投影預算（固定且確定，利於 attachment service 快取 variant id）。
 */
export const DEFAULT_IMAGE_PIXEL_BUDGET = 640000;
export const DEFAULT_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
