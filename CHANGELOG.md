# Changelog

All notable changes to `opencode-next` (`OpenCode-Next-for-DSH`) are documented in this file.

## [2.0.0] - 2026-12-25

### Breaking Changes
- **Removed the unofficial free OAuth lane** (Bun transport, device-code login, anonymous channel, free-model probing, fallback store, multi-account store, and `opencode-next-login` CLI). Following upstream OpenCode `2.5+` / `2.6+` restrictions, use the official OpenCode client for free models.
- **Unified the OpenCode Go provider ID** from `opencode-go-subscription` to `opencode-next` (configurable via `providerId`). Re-select models under `opencode-next` in DSH after upgrading.
- Legacy v1 free-lane state files (`opencode-next.{accounts,models,picker,token}.json`) are ignored and never deleted automatically.

### Added
- **Local Usage Snapshot & Per-Model Ledger** (`lib/go/usage-ledger.js`): records quota window snapshots (`5h`, `7D`, `1M`, up to 360 returned) and sanitized per-model inference stats (`calls`, `errors`, `inputTokens`, `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, `reasoningTokens`, cache hit rate, avg latency, and upstream `cost`), plus per-day per-model breakdowns (`daily[].models`) and up to 50 recent request events. Never stores prompts, replies, session IDs, or API keys.
- **Quota Trend Charts & Pace Projections**: interactive SVG trend line chart across `5h` (focused 6h window) / `7D` / `1M` windows with hover tooltips, burn rate (`%/hr`), projected reset-time usage, `Limit reached` state at `100%`, and ETA to limit (handles quota reset dips).
- **Daily Token Breakdown Chart & Sortable Model Table**: interactive SVG stacked bar chart (`Today`, `7D`, `30D`, `All`) with **By Token / By Model** mode toggle and rich hover tooltips showing exact totals, per-model breakdown, and token split; JSON export and two-step ledger clear.
- **Upgraded 5-Tab Dashboard** (`lib/ui.js`): redesigned **Overview**, **Usage**, **Models**, **Requests**, and **Settings** tabs with `.ocg2-*` scoped CSS, `繁` / `簡` / `EN` switching, full mixed light/dark theme isolation, original silver-blue chain logo, and a **Refresh Models** button in the Models tab.
- **Standalone Requests Tab**: dedicated filterable (`All` / `OK` / `Errors`), searchable view of the last 50 local requests including latency, tokens, cost, and billing source.
- **Go Context Window Overrides**: click any model's context size in the Models tab to set/reset a custom DSH budget override (`1,024`–`100,000,000`).
- **Batch Picker Operations & Capability Filters**: filter by `Tools`, `Reasoning`, `Image`, search, select/clear matching models, or return to auto mode.
- **Subagent Tier Helper** (`lib/go/subagent-tiers.js`): tag models as `light`, `standard`, or `reasoning` and copy a ready-to-paste `subagent-model-selection-settings` YAML whitelist for `~/.dsh/settings.yaml`.
- **Configurable Background Auto-Refresh** (`lib/go/settings-store.js`): choose `Off`, `5m`, `15m`, `30m`, or `60m` read-only `/usage` polling.
- **Side-by-Side Dev Channel Support** (`lib/brand.js`, `scripts/switch-channel.mjs`): switch between `opencode-next-v2-dev` (private, isolated alongside `v1.1.2`) and `opencode-next@2.0.0`.

### Fixed
- **In-flight background refresh race** (`lib/go/service.js`): kept `connectionState = 'connected'` (exposing `refreshing: true`) during same-fingerprint background refreshes so active conversations never abort with `OpenCode Go subscription is not verified/connected.`.
- **Cross-model switch compaction failure** (`lib/go/catalog.js`, `lib/go/adapter.js`): added `resolveSafeDefaultMaxTokens(rawOutput, contextWindow)` (`DEFAULT_SAFE_MAX_OUTPUT_CAP = 65536`) and request-time clamping so models whose upstream catalog reports `limit.output >= limit.context` (such as `kimi-k3.2-flash`, `kimi-k3`, `kimi-k3.1-pro`, `kimi-k3.1-pro-fast`, `grok-4.7`, `subq-savant-1.4`, and `subq-savant-1.5`) never trigger `MODEL_SWITCH_COMPACTION_FAILED`.

## [1.1.2] - 2026-12-21

### Changed
- Updated the `FreeUsageLimitError` (`429`) hint in `lib/failures.js` to accurately explain the current OpenCode `2.5+` / `2.6+` free-channel restriction ([#2](https://github.com/kizaki-R/OpenCode-Next-for-DSH/issues/2)): upstream now rejects requests from third-party transports (including system Bun) with `429 FreeUsageLimitError` even when the official client still works on the same account and network. Users needing native DSH tool-calling should use **OpenCode Go** (API Key subscription, unaffected), or use the official OpenCode client directly for free models.

## [1.1.1] - 2026-12-21

### Fixed
- Fixed OpenCode Go usage accounting in `lib/stream.js` ([#3](https://github.com/kizaki-R/OpenCode-Next-for-DSH/issues/3)): `usage.opencode.tokens` is now mapped to DSH's uncached `inputTokens`, `cacheReadTokens` (`cache_read`), `cacheWriteTokens` (`cache_write_5m + cache_write_1h`), and reasoning/output fields, with `totalTokens` counting each billed bucket once. When the Go breakdown is absent, standard `prompt_tokens_details` cache fields (including DeepSeek `prompt_cache_hit_tokens`) are honored and subtracted from uncached input. Previously `prompt_tokens` was stored as fully uncached input, so cache hits disappeared and downstream cost estimates used the uncached input rate.

## [1.1.0] - 2026-12-16

### Added
- Added `GO_SAFE_RETRY_POLICY` in `lib/go/adapter.js` enabling up to 3 DSH host retries (`3s` / `6s` / `10s`, respecting upstream `Retry-After` up to 60s) for pre-output transient OpenCode Go failures (`SERVER`, `TIMEOUT`, `TRANSPORT`, and short `RATE_LIMIT`), making long-running unattended `/goal` tasks resilient to transient blips while strictly preventing replay after partial output (`emitted`) and never retrying `QUOTA`, `AUTH`, `INVALID_REQUEST`, `MODEL_UNAVAILABLE`, or blocked `3xx` redirects.
- Added `goSubscription.streamIdleTimeoutMs` (`GO_DEFAULT_STREAM_IDLE_MS = 120000`) in `lib/constants.js`, `lib/config.js`, and `lib/index.js` so OpenCode Go mid-stream thinking pauses tolerate up to 120s by default without altering the global `streamIdleTimeoutMs` default (`60000`).
- Added SSE keep-alive activity reporting (`onActivity`) in `lib/stream.js` wired to both `OpenCodeOAuthAdapter` and `OpenCodeGoAdapter` watchdogs (`touch()`), preventing false idle aborts while upstream keep-alive comments arrive, bounded by a 3x maximum silent hard cap to prevent infinite hangs.

### Fixed
- Fixed sticky lockout in `lib/go/service.js` where a transient refresh error (`5xx`, timeout, or `429`) on startup or manual refresh downgraded an already-verified same-fingerprint Go connection out of `connected` and emptied the picker; verified models now stay usable while uncertain usage is cleared and the error is still surfaced.
- Mapped blocked `3xx` redirects (`redirect-blocked` / `invalid-destination`) and non-retryable `invalid-response` errors in `lib/go/adapter.js` to `INVALID_REQUEST` so they never fall into retryable transport/server buckets.

## [1.0.5] - 2026-11-26

### Added
- Added root `icon.svg` (`./icon`) and localized plugin metadata (`locale/en.json`, `locale/zh.json`, `locale/zh-Hant.json`) so DSH's Installed Plugins list displays the OpenCode-Next logo, title, and localized description.
- Integrated DSH host HTTP route admission via `connection.requestRejection` (`401`/`403` empty-body rejections with `cache-control: no-store` and fail-closed error handling) in `lib/web-api.js`, while retaining explicit `sec-fetch-site` and local loopback fallback checks for older DSH releases (`>=0.1.5-rc.1 <0.3.0`).

### Changed
- Recorded DSH `0.2.1-rc.5` in `dsh.compatibility.dshReleases` in `package.json`.

## [1.0.4] - 2026-11-26

### Fixed
- Fixed DSH dark mode contrast across inset surfaces, fact labels, and device sign-in links (`--ocoa-sunk`, `--ocoa-sunk2`, `.ocoa-fact-label`, `.ocoa-link`) by deriving tints via `color-mix` from active surface and foreground tokens ([#1](https://github.com/kizaki-R/OpenCode-Next-for-DSH/pull/1)).
- Fixed native `<select>` / `<option>` popups in dark mode by explicitly inheriting theme surface/foreground colors and `color-scheme`, and fixed undefined CSS variables in `.ocoa-go-row` and `.ocoa-go-pill`.

### Changed
- Replaced the header language `<select>` dropdown with three segmented buttons (`繁` / `简` / `EN`) matching the compact per-page switcher design while keeping system-locale fallback intact.
- Added a dynamic sun/moon light/dark theme toggle button to the left of the language switcher that tracks DSH's host `data-ds-dark-theme` attribute by default and allows independent per-page overrides.
- Added a footer bar showing the maintainer link (`@kizaki-R`), GitHub repository, issue tracker, and dynamic `npm v<version>` link.
- Changed the Free Models tab's **One-click probe** button to probe only checked models (`m.shown === true`) in default and **Available** views, disabling the button when no models are checked while preserving filtered probing under failure-reason filters or search.

## [1.0.3] - 2026-11-25

### Fixed
- Raised OpenCode Go default first-event timeout from 30 s to 180 s (`GO_DEFAULT_FIRST_EVENT_MS = 180000`) so large-context prefill and thinking turns do not abort prematurely at 30 s.
- Exposed `goSubscription.firstEventTimeoutMs` in `lib/config.js` and wired it through `lib/index.js` to `OpenCodeGoAdapter`.
- Kept `GO_NO_RETRY_POLICY` unchanged so billed Go requests are never re-sent automatically.

## [1.0.2] - 2026-11-25

### Fixed
- Made `canonicalSessionId()` in `lib/client.js` deterministic across 1 ms clock ticks so multi-turn conversations keep one `x-opencode-session` ID.
- Guarded `document.addEventListener` / `querySelector` and added click-listener teardown in `lib/ui.js` nav-icon patching.

### Changed
- Added DSH UI screenshots and `screenshots.json`.
- Fixed CI matrix across Ubuntu/Windows and Node 20/22 with isolated auth fixtures, `setup-bun`, and cross-platform Bun path resolution.

## [1.0.1] - 2026-11-24

### Fixed
- Enabled `goSubscription.enabled` by default in `lib/config.js` so OpenCode Go works after saving a Personal API Key without editing `cordis.patch.yml` (set `goSubscription.enabled: false` to disable).

### Changed
- Updated `goDisabledHint` messages in `lib/ui.js` (`en`, `zh`, `zh-Hant`) and added brand icons and EN/zh-TW README banners in `assets/`.

## [1.0.0] - 2026-11-23

### Added
- Initial release of `OpenCode-Next` (`opencode-next`) for DeepSeek Harness (DSH): dual-track OAuth free models, Bun transport, model probing and picker curation, and OpenCode Go subscription support with 5h/7D/1M usage gauges.
