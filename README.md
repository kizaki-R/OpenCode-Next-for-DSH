# OpenCode-Next (`opencode-next`) v2.0.0

English | [繁體中文](./README.zh-TW.md)

Dedicated **OpenCode Go** subscription provider and usage dashboard for **DeepSeek Harness (DSH)**.

> **Breaking Change in v2.0.0**
> - The unofficial free OAuth lane (Bun transport, device-code login, anonymous channel, and free-model probing) has been **removed** following upstream OpenCode `2.5+` / `2.6+` client restrictions.
> - The OpenCode Go provider ID is unified from `opencode-go-subscription` to **`opencode-next`** (override via `providerId` in plugin config if needed).
> - Legacy v1 free-lane state files (`opencode-next.{accounts,models,picker,token}.json`) are ignored and **never deleted automatically**.

## Highlights

- **Dedicated OpenCode Go Provider**: Connects exclusively to official `https://opencode.ai/inference/go/*` endpoints (`redirect: 'manual'`, fixed origin, real DSH `sessionId`, no CLI spoofing).
- **Quota Gauges, Trends & Pace Projections**: Tracks `5h Rolling`, `7D Weekly`, and `1M Monthly` usage windows, persists local time-series snapshots, renders SVG trend curves, and estimates burn rate (`%/hr`), projected reset-time usage, and ETA to limit.
- **Per-Model Usage Ledger**: Records sanitized token & billing telemetry locally for every request sent through this plugin (`inputTokens`, `cacheReadTokens`, `cacheWriteTokens`, `outputTokens`, `reasoningTokens`, cache hit rate, latency, success rate, and upstream `cost` when provided). Zero prompts, replies, or keys are stored.
  - *Scope note*: Only requests sent through this plugin appear in the per-model ledger; usage from official OpenCode clients is reflected in the upstream quota percentages.
- **Upgraded 5-Tab Dashboard**: **Overview**, **Usage**, **Models**, **Requests**, and **Settings** with interactive chart hover tooltips (**By Token / By Model** stacked bar mode), a **Refresh Models** button, standalone filterable recent request logs, `繁` / `簡` / `EN` language switching, and light/dark theme toggle.
- **Model Curation & Context Overrides**: Search, filter by eligibility and capability (`Tools`, `Reasoning`, `Image`), batch select/deselect, and override per-model context windows (`1,024`–`100,000,000`).
- **Subagent Tier Helper**: Tag Go models as `Light / Fast`, `Standard`, or `Reasoning` and copy a ready-to-paste `subagent-model-selection-settings` YAML whitelist for `~/.dsh/settings.yaml`.
- **Safe Host Retries & Keep-Alive Watchdog**: Up to 3 pre-output retries (`3s / 6s / 10s`) on transient errors (`5xx`, timeout, transport, short `429 <= 60s`). Quota exhaustion, auth errors, redirects, and mid-stream drops never retry.
- **Isolated Side-by-Side Dev Mode**: Run `npm run channel:dev` to develop/test alongside `v1.1.2` as `opencode-next-v2-dev` (`private: true`, separate API prefix, CSS scope, nav tab, and state files), and `npm run channel:prod` before release.

## Configuration

```jsonc
{
  "enabled": true,
  "providerId": "opencode-next",       // unified in v2.0.0
  "credentialRef": "OPENCODE_GO_API_KEY",
  "firstEventTimeoutMs": 180000,
  "streamIdleTimeoutMs": 120000,
  "autoRefreshMinutes": 15,            // 0 disables background /usage polling
  "imagePixelBudget": 640000,
  "imageMaxBytes": 2097152
}
```

## Migration from v1.x

1. Update or reinstall `opencode-next` (`v2.0.0`).
2. Re-select your Go models in DSH under the unified provider **`opencode-next`** (previously `opencode-go-subscription`).
3. Your saved `OPENCODE_GO_API_KEY` in DSH credentials and `opencode-next.go-picker.json` / `opencode-go.cache.json` continue to work unchanged.
4. For free OpenCode models, use the official OpenCode client directly.

## Development & Verification

```bash
npm run check     # Syntax check across all modules
npm test          # Full test suite + real user data guard + tarball integrity
npm run smoke     # Read-only load & credential smoke check
```

### Side-by-Side Dev vs. Release Identity

```bash
npm run channel:dev   # Switch to opencode-next-v2-dev (private, isolated alongside v1.1.2)
npm run channel:prod  # Switch back to opencode-next@2.0.0 before publishing
```

## License

MIT License — see [LICENSE](./LICENSE) and [CHANGELOG.md](./CHANGELOG.md).
