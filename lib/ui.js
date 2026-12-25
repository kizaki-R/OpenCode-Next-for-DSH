/**
 * OpenCode-Next v2.0.0 Settings Dashboard (browser half).
 * Pure OpenCode Go subscription management, usage projections, per-model breakdown,
 * context window overrides, and subagent tier helper.
 *
 * Uses only window.__ModuleLoader__.load({ id, factory }) and require('react').
 * Channel block below is managed by scripts/switch-channel.mjs so dev and prod
 * can run side-by-side inside the same DSH profile without collisions.
 */

/* @ocn-channel:start */
const _OCN_CHANNEL = {
  channel: 'dev',
  id: 'opencode-next-v2-dev',
  navLabel: 'OpenCode-Next v2 (Dev)',
  navOrder: 16,
  apiPrefix: '/opencode-next-v2-dev/api',
  styleId: 'opencode-next-v2-dev-settings-style',
  storagePrefix: 'opencode-next-v2-dev'
};
/* @ocn-channel:end */

window.__ModuleLoader__.load({
  id: _OCN_CHANNEL.id,
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const API = _OCN_CHANNEL.apiPrefix;
    const NS = _OCN_CHANNEL.id;
    const STYLE_ID = _OCN_CHANNEL.styleId;
    const NAV_LABEL = _OCN_CHANNEL.navLabel;
    const NAV_ORDER = _OCN_CHANNEL.navOrder;
    const IS_DEV = _OCN_CHANNEL.channel === 'dev';

    const LANG_KEY = `${_OCN_CHANNEL.storagePrefix}.language`;
    const THEME_KEY = `${_OCN_CHANNEL.storagePrefix}.theme`;
    const RANGE_KEY = `${_OCN_CHANNEL.storagePrefix}.usage-range`;

    /* ----------------------------------------------------------- Copy Dictionaries */
    const COPY = {
      en: {
        nav: 'OpenCode-Next',
        title: 'OpenCode-Next',
        subtitle: 'OpenCode Go quota, trends, per-model token usage, and subagent tier helper.',
        devBanner: 'Side-by-side dev build (v2.0.0) — isolated from v1.1.2 data files. Shares OPENCODE_GO_API_KEY read-only.',
        tabOverview: 'Overview',
        tabUsage: 'Usage',
        tabModels: 'Models',
        tabSettings: 'Settings',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        retry: 'Retry',
        cancel: 'Cancel',
        save: 'Save',
        saving: 'Saving…',
        reset: 'Reset',
        close: 'Close',
        copy: 'Copy YAML',
        copied: 'Copied',
        loading: 'Loading OpenCode Go status…',
        loadError: 'Could not load status from host.',
        stateConnected: 'Connected',
        stateChecking: 'Checking…',
        stateUnconfigured: 'API Key missing',
        stateDisabled: 'Disabled',
        stateInvalidKey: 'Invalid API key',
        stateNoEntitlement: 'No Go plan',
        statePermission: 'Policy denied',
        stateRedirect: 'Redirect blocked',
        stateInvalidResponse: 'Unexpected response',
        stateRateLimited: 'Rate limited',
        stateTransient: 'Temporary error',
        lastSync: 'Last sync',
        neverSynced: 'Not synced yet',
        providerLabel: 'Provider',
        autoRefreshLabel: 'Auto-refresh',
        autoRefreshOff: 'Off',
        autoRefreshEvery: 'Every {m}m',
        winRolling: '5h Rolling',
        winWeekly: '7D Weekly',
        winMonthly: '1M Monthly',
        remainingPct: '{p}% left',
        resetsIn: 'Resets in {t}',
        resetsAt: 'Resets {t}',
        resetUnknown: 'Reset time unavailable',
        rateHour: '{r}%/hr',
        projEnd: 'Projected at reset: {p}%',
        projExceed: 'Est. limit in {t}',
        projSafe: 'On pace',
        projWarn: 'Watch pace',
        projCritical: 'Near limit',
        projNoRate: 'Need more snapshots for pace',
        projMethodElapsed: 'avg',
        projMethodSnap: 'snapshots',
        projFlat: 'Steady pace (no new usage yet)',
        trendTitle: 'Quota Trend (Local Snapshots)',
        trendEmpty: 'No quota snapshots yet. Refresh status over time to build a trend curve.',
        trendPoints: '{n} snapshots',
        kpiTitle: 'Summary ({range})',
        kpiCalls: 'Calls',
        kpiTokens: 'Total Tokens',
        kpiCacheRate: 'Cache Hit',
        kpiCost: 'Est. Cost',
        kpiLatency: 'Avg Latency',
        kpiErrors: 'Errors',
        topModelsTitle: 'Top Models',
        noUsageData: 'No local Go inference recorded in this range yet.',
        rangeToday: 'Today',
        range7d: '7D',
        range30d: '30D',
        rangeAll: 'All',
        dailyChartTitle: 'Daily Token Breakdown',
        legendInput: 'Uncached In',
        legendCacheRead: 'Cache Read',
        legendCacheWrite: 'Cache Write',
        legendOutput: 'Output',
        modelUsageTitle: 'Per-Model Breakdown',
        colModel: 'Model',
        colCalls: 'Calls',
        colInput: 'Input',
        colCacheRead: 'Cache Read',
        colCacheWrite: 'Cache Write',
        colOutput: 'Output',
        colReasoning: 'Reasoning',
        colTotal: 'Total',
        colCachePct: 'Cache %',
        colSuccess: 'OK %',
        colLatency: 'Latency',
        colCost: 'Cost',
        usageBoundary: 'Counts only requests sent through this plugin. Usage from official OpenCode clients is reflected in the upstream quota percentages above. No prompts, replies, or keys are stored.',
        exportLedger: 'Export JSON',
        clearLedger: 'Clear Ledger',
        clearLedgerConfirm: 'Click again to confirm clearing all local snapshots and per-model usage stats.',
        ledgerCleared: 'Local usage ledger cleared.',
        filterAll: 'All',
        filterPicker: 'In Picker',
        filterPreview: 'Preview Only',
        capTools: 'Tools',
        capReasoning: 'Reasoning',
        capImage: 'Image',
        searchPlaceholder: 'Search model ID or name…',
        batchSelect: 'Select matching',
        batchDeselect: 'Clear matching',
        batchAuto: 'Auto mode',
        colPicker: 'Show',
        colContext: 'Context',
        colOutputCap: 'Max Out',
        colCaps: 'Capabilities',
        colTier: 'Subagent Tier',
        tierNone: 'Unassigned',
        tierLight: 'Light / Fast',
        tierStandard: 'Standard',
        tierReasoning: 'Reasoning',
        modelsEmpty: 'No Go models cached yet. Connect with a valid API key and refresh.',
        modelsNoMatch: 'No models match your current filter.',
        overrideBadge: 'Custom',
        ctxModalTitle: 'Context Window Override',
        ctxCatalogVal: 'Catalog value',
        ctxInputLabel: 'Custom context window (tokens)',
        ctxRangeNote: 'Allowed range: 1,024 – 100,000,000. Only affects DSH budget calculation, not upstream limits.',
        ctxRestoreDefault: 'Restore catalog default',
        ctxSaved: 'Context window saved.',
        ctxReset: 'Restored catalog default.',
        expandId: 'ID',
        expandOwner: 'Owner',
        expandModalitiesIn: 'Input',
        expandModalitiesOut: 'Output',
        expandReason: 'Preview only',
        expandUsage: 'All-time local usage',
        expandTextOnly: 'Text only',
        expandImageOk: 'Supports image input',
        credTitle: 'API Key & Connection',
        credRefLabel: 'Credential ref',
        credStored: 'Saved in DSH',
        credEnv: 'From env var',
        credMissing: 'Not set',
        credFingerprint: 'Fingerprint',
        credPlaceholder: 'Enter OpenCode Console Personal API Key…',
        credPlaceholderReplace: 'Enter new key to replace existing…',
        credSave: 'Save & Verify',
        credClear: 'Clear Saved Key',
        credClearConfirm: 'Click again to clear the saved API key from DSH credentials.',
        credReadonly: 'DSH credential write API is unavailable in this process. Set the environment variable instead.',
        credSaved: 'API key saved and verified.',
        credCleared: 'Saved API key cleared.',
        credConsole: 'Open OpenCode Console',
        credNote: 'Keys are stored only in DSH credentials service and never returned to the browser.',
        clearCache: 'Clear Cached Models',
        cacheCleared: 'Go cache cleared.',
        settingsPollingTitle: 'Background Refresh & Reliability',
        settingsRefreshDesc: 'Automatically polls GET /inference/go/v1/usage & /models to keep quota trends up to date without consuming inference tokens.',
        settingsTimeouts: 'Timeouts',
        settingsRetry: 'Safe Retries',
        settingsRetryDetail: 'Up to 3 host retries (3s / 6s / 10s) only on pre-output transient errors (5xx / timeout / transport / short 429 <= 60s). Quota exhaustion, auth errors, and mid-stream drops never retry.',
        subagentTitle: 'Subagent Model Selection Helper',
        subagentDesc: 'DSH defaults to snapshot-at-spawn (subagents inherit the parent model). Tag models in the Models tab to generate a tiered allowedModels whitelist for ~/.dsh/settings.yaml.',
        subagentResetTiers: 'Reset to suggested tiers',
        subagentTiersReset: 'Subagent tiers reset to defaults.',
        eventsTitle: 'Recent Requests (Local)',
        eventsEmpty: 'No requests recorded yet.',
        eventTime: 'Time',
        eventStatus: 'Status',
        eventOk: 'OK',
        diagTitle: 'Diagnostics & State Paths',
        lastBillingLabel: 'Last billing source',
        allowanceLabel: 'Last allowance',
        themeLight: 'Switch to light mode',
        themeDark: 'Switch to dark mode',
        copiedToast: 'Copied YAML to clipboard.',
        copyFailed: 'Clipboard copy failed — select and copy manually.',
        tabEvents: 'Requests',
        projLimitReached: 'Limit reached',
        topModelStat: '{calls} calls · {tokens} tokens · {cache}% cache',
        refreshModels: 'Refresh Models',
        modelsRefreshed: 'Model catalog refreshed.',
        chartModeTokens: 'By Token',
        chartModeModels: 'By Model',
        tooltipTokens: '{n} tokens',
        tooltipCalls: '{n} calls',
        tooltipTokenSplit: 'Token Breakdown',
        tooltipModelSplit: 'Models',
        eventsFilterAll: 'All',
        eventsFilterOk: 'OK',
        eventsFilterErr: 'Errors',
        eventsSearchPlaceholder: 'Filter by model or error…',
        eventsSummary: '{shown} / {total} requests',
        colBilling: 'Billing'
      },
      zh: {
        nav: 'OpenCode-Next',
        title: 'OpenCode-Next',
        subtitle: 'OpenCode Go 订阅额度、趋势推估、各模型 token 明细与子代理分层辅助。',
        devBanner: '并行开发测试版（v2.0.0）— 与 v1.1.2 数据文件完全隔离，只读共用 OPENCODE_GO_API_KEY。',
        tabOverview: '总览',
        tabUsage: '用量明细',
        tabModels: '模型',
        tabSettings: '设置与诊断',
        refresh: '刷新',
        refreshing: '刷新中…',
        retry: '重试',
        cancel: '取消',
        save: '保存',
        saving: '保存中…',
        reset: '恢复默认',
        close: '关闭',
        copy: '复制 YAML',
        copied: '已复制',
        loading: '正在读取 OpenCode Go 状态…',
        loadError: '无法从宿主读取状态。',
        stateConnected: '已连接',
        stateChecking: '验证中…',
        stateUnconfigured: '未配置 API Key',
        stateDisabled: '已停用',
        stateInvalidKey: 'API Key 无效',
        stateNoEntitlement: '无 Go 订阅',
        statePermission: '策略拒绝',
        stateRedirect: '重定向已拦截',
        stateInvalidResponse: '响应格式异常',
        stateRateLimited: '触发限流',
        stateTransient: '暂时性错误',
        lastSync: '上次同步',
        neverSynced: '尚未同步',
        providerLabel: 'Provider',
        autoRefreshLabel: '自动刷新',
        autoRefreshOff: '关闭',
        autoRefreshEvery: '每 {m} 分钟',
        winRolling: '5 小时滚动',
        winWeekly: '7 天周额度',
        winMonthly: '1 月度额度',
        remainingPct: '剩余 {p}%',
        resetsIn: '{t} 后重置',
        resetsAt: '重置时间 {t}',
        resetUnknown: '无重置时间',
        rateHour: '{r}% / 小时',
        projEnd: '重置前预计达 {p}%',
        projExceed: '预计 {t} 后触顶',
        projSafe: '节奏安全',
        projWarn: '需留意消耗',
        projCritical: '接近上限',
        projNoRate: '快照不足，暂无法推估',
        projMethodElapsed: '窗口均值',
        projMethodSnap: '快照推算',
        projFlat: '消耗平稳（暂无新增用量）',
        trendTitle: '额度趋势（本地快照）',
        trendEmpty: '尚无额度快照记录，持续刷新后将自动绘制趋势曲线。',
        trendPoints: '{n} 笔快照',
        kpiTitle: '区间汇总（{range}）',
        kpiCalls: '调用次数',
        kpiTokens: '总 Token',
        kpiCacheRate: '缓存命中率',
        kpiCost: '估算费用',
        kpiLatency: '平均耗时',
        kpiErrors: '错误数',
        topModelsTitle: '常用模型 Top 3',
        noUsageData: '该区间内尚无本插件发起的 Go 推理记录。',
        rangeToday: '今日',
        range7d: '近 7 天',
        range30d: '近 30 天',
        rangeAll: '全部',
        dailyChartTitle: '每日 Token 构成',
        legendInput: '未缓存输入',
        legendCacheRead: '缓存读取',
        legendCacheWrite: '缓存写入',
        legendOutput: '输出',
        modelUsageTitle: '各模型用量明细',
        colModel: '模型',
        colCalls: '次数',
        colInput: '输入',
        colCacheRead: '缓存读',
        colCacheWrite: '缓存写',
        colOutput: '输出',
        colReasoning: '推理',
        colTotal: '总计',
        colCachePct: '缓存率',
        colSuccess: '成功率',
        colLatency: '平均耗时',
        colCost: '费用',
        usageBoundary: '仅统计经由本插件发起的请求；官方 OpenCode 客户端或其他渠道的消耗只体现在上方配额百分比中。不保存对话内容、回复或密钥。',
        exportLedger: '导出 JSON',
        clearLedger: '清空账本',
        clearLedgerConfirm: '再次点击确认清空所有本地快照与模型统计。',
        ledgerCleared: '本地用量账本已清空。',
        filterAll: '全部',
        filterPicker: '已入菜单',
        filterPreview: '仅预览',
        capTools: '工具',
        capReasoning: '推理',
        capImage: '图片',
        searchPlaceholder: '搜索模型 ID 或名称…',
        batchSelect: '全选当前筛选',
        batchDeselect: '取消当前筛选',
        batchAuto: '恢复自动',
        colPicker: '显示',
        colContext: '上下文',
        colOutputCap: '最大输出',
        colCaps: '能力',
        colTier: '子代理分层',
        tierNone: '未指定',
        tierLight: '轻量 / 快速',
        tierStandard: '标准主力',
        tierReasoning: '重度推理',
        modelsEmpty: '尚未获取 Go 模型目录，请先配置 API Key 并刷新。',
        modelsNoMatch: '没有符合筛选条件的模型。',
        overrideBadge: '已覆写',
        ctxModalTitle: '覆写上下文窗口',
        ctxCatalogVal: '目录默认',
        ctxInputLabel: '自定义上下文容量（tokens）',
        ctxRangeNote: '允许范围：1,024 – 100,000,000。仅影响 DSH 预算计算，不会提高上游限制。',
        ctxRestoreDefault: '恢复目录默认',
        ctxSaved: '上下文窗口已保存。',
        ctxReset: '已恢复目录默认值。',
        expandId: '模型 ID',
        expandOwner: '所属',
        expandModalitiesIn: '输入模态',
        expandModalitiesOut: '输出模态',
        expandReason: '仅预览原因',
        expandUsage: '历史累计调用',
        expandTextOnly: '仅支持文本',
        expandImageOk: '支持图片输入',
        credTitle: 'API Key 与连接',
        credRefLabel: '凭据键名',
        credStored: '已存 DSH 凭据',
        credEnv: '来自环境变量',
        credMissing: '未设置',
        credFingerprint: '指纹',
        credPlaceholder: '输入 OpenCode Console Personal API Key…',
        credPlaceholderReplace: '输入新密钥以替换现有密钥…',
        credSave: '保存并验证',
        credClear: '清除已存密钥',
        credClearConfirm: '再次点击确认清除 DSH 中保存的 API Key。',
        credReadonly: '当前进程不支持写入 DSH 凭据，请改用环境变量。',
        credSaved: 'API Key 已保存并完成验证。',
        credCleared: '已清除保存的 API Key。',
        credConsole: '打开 OpenCode Console',
        credNote: '密钥仅写入宿主凭据服务，永不回传浏览器明文。',
        clearCache: '清除模型缓存',
        cacheCleared: 'Go 缓存已清除。',
        settingsPollingTitle: '后台刷新与可靠性',
        settingsRefreshDesc: '定时轮询只读的 /usage 与 /models 接口，持续累积趋势数据且不消耗推理额度。',
        settingsTimeouts: '超时设置',
        settingsRetry: '安全重试',
        settingsRetryDetail: '仅在未输出内容前的暂时性错误（5xx / 超时 / 断连 / 短 429 <= 60s）最多重试 3 次（3s / 6s / 10s）。额度用尽、鉴权失败与半途中断绝不重试。',
        subagentTitle: '子代理模型分层辅助',
        subagentDesc: 'DSH 默认在创建子代理时继承父会话模型（snapshot-at-spawn）。可在「模型」页标记分层，一键生成 allowedModels 配置片段。',
        subagentResetTiers: '重置为推荐分层',
        subagentTiersReset: '已重置为推荐分层。',
        eventsTitle: '最近请求记录（本地）',
        eventsEmpty: '尚无请求记录。',
        eventTime: '时间',
        eventStatus: '状态',
        eventOk: '成功',
        diagTitle: '诊断与本地路径',
        lastBillingLabel: '最近计费来源',
        allowanceLabel: '最近 allowance',
        themeLight: '切换浅色主题',
        themeDark: '切换深色主题',
        copiedToast: '已复制 YAML 到剪贴板。',
        copyFailed: '复制失败，请手动选中复制。',
        tabEvents: '请求记录',
        projLimitReached: '已达上限',
        topModelStat: '{calls} 次 · {tokens} tokens · 缓存 {cache}%',
        refreshModels: '更新模型列表',
        modelsRefreshed: '已更新模型列表。',
        chartModeTokens: '按 Token',
        chartModeModels: '按模型',
        tooltipTokens: '{n} tokens',
        tooltipCalls: '{n} 次调用',
        tooltipTokenSplit: 'Token 构成',
        tooltipModelSplit: '模型明细',
        eventsFilterAll: '全部',
        eventsFilterOk: '成功',
        eventsFilterErr: '失败',
        eventsSearchPlaceholder: '按模型或错误码筛选…',
        eventsSummary: '显示 {shown} / {total} 笔',
        colBilling: '计费来源'
      },
      'zh-Hant': {
        nav: 'OpenCode-Next',
        title: 'OpenCode-Next',
        subtitle: 'OpenCode Go 訂閱額度、趨勢推估、各模型 token 明細與子代理分層輔助。',
        devBanner: '雙開開發測試版（v2.0.0）— 與 v1.1.2 資料檔完全隔離，唯讀共用 OPENCODE_GO_API_KEY。',
        tabOverview: '總覽',
        tabUsage: '用量明細',
        tabModels: '模型',
        tabSettings: '設定與診斷',
        refresh: '重新整理',
        refreshing: '更新中…',
        retry: '重試',
        cancel: '取消',
        save: '儲存',
        saving: '儲存中…',
        reset: '恢復預設',
        close: '關閉',
        copy: '複製 YAML',
        copied: '已複製',
        loading: '正在讀取 OpenCode Go 狀態…',
        loadError: '無法從宿主讀取狀態。',
        stateConnected: '已連線',
        stateChecking: '驗證中…',
        stateUnconfigured: '尚未設定 API Key',
        stateDisabled: '已停用',
        stateInvalidKey: 'API Key 無效',
        stateNoEntitlement: '無 Go 訂閱',
        statePermission: '原則拒絕',
        stateRedirect: '重導向已攔截',
        stateInvalidResponse: '回應格式異常',
        stateRateLimited: '觸發限流',
        stateTransient: '暫時性錯誤',
        lastSync: '上次同步',
        neverSynced: '尚未同步',
        providerLabel: 'Provider',
        autoRefreshLabel: '自動更新',
        autoRefreshOff: '關閉',
        autoRefreshEvery: '每 {m} 分鐘',
        winRolling: '5 小時滾動',
        winWeekly: '7 天週額度',
        winMonthly: '1 月度額度',
        remainingPct: '剩餘 {p}%',
        resetsIn: '{t} 後重置',
        resetsAt: '重置時間 {t}',
        resetUnknown: '無重置時間',
        rateHour: '{r}% / 小時',
        projEnd: '重置前預計達 {p}%',
        projExceed: '預計 {t} 後觸頂',
        projSafe: '節奏安全',
        projWarn: '留意消耗',
        projCritical: '接近上限',
        projNoRate: '快照不足，暫無法推估',
        projMethodElapsed: '視窗均值',
        projMethodSnap: '快照推算',
        projFlat: '消耗平緩（暫無新增用量）',
        trendTitle: '額度趨勢（本機快照）',
        trendEmpty: '尚無額度快照紀錄，持續重新整理後會自動繪製趨勢曲線。',
        trendPoints: '{n} 筆快照',
        kpiTitle: '區間彙總（{range}）',
        kpiCalls: '呼叫次數',
        kpiTokens: '總 Token',
        kpiCacheRate: '快取命中率',
        kpiCost: '估算費用',
        kpiLatency: '平均耗時',
        kpiErrors: '錯誤數',
        topModelsTitle: '常用模型 Top 3',
        noUsageData: '此區間內尚無透過本外掛發起的 Go 推論紀錄。',
        rangeToday: '今日',
        range7d: '近 7 天',
        range30d: '近 30 天',
        rangeAll: '全部',
        dailyChartTitle: '每日 Token 組成',
        legendInput: '未快取輸入',
        legendCacheRead: '快取讀取',
        legendCacheWrite: '快取寫入',
        legendOutput: '輸出',
        modelUsageTitle: '各模型用量明細',
        colModel: '模型',
        colCalls: '次數',
        colInput: '輸入',
        colCacheRead: '快取讀',
        colCacheWrite: '快取寫',
        colOutput: '輸出',
        colReasoning: '推理',
        colTotal: '總計',
        colCachePct: '快取率',
        colSuccess: '成功率',
        colLatency: '平均耗時',
        colCost: '費用',
        usageBoundary: '僅統計經由本外掛發起的請求；官方 OpenCode 客戶端或其他管道的消耗只會反映在上方配額百分比中。不儲存對話內容、回覆或金鑰。',
        exportLedger: '匯出 JSON',
        clearLedger: '清空帳本',
        clearLedgerConfirm: '再按一次確認清空所有本機快照與模型統計。',
        ledgerCleared: '本機用量帳本已清空。',
        filterAll: '全部',
        filterPicker: '已入選單',
        filterPreview: '僅預覽',
        capTools: '工具',
        capReasoning: '推理',
        capImage: '圖片',
        searchPlaceholder: '搜尋模型 ID 或名稱…',
        batchSelect: '全選目前篩選',
        batchDeselect: '取消目前篩選',
        batchAuto: '恢復自動',
        colPicker: '顯示',
        colContext: '上下文',
        colOutputCap: '最大輸出',
        colCaps: '能力',
        colTier: '子代理分層',
        tierNone: '未指定',
        tierLight: '輕量 / 快速',
        tierStandard: '標準主力',
        tierReasoning: '重度推理',
        modelsEmpty: '尚未取得 Go 模型目錄，請先設定 API Key 並重新整理。',
        modelsNoMatch: '沒有符合篩選條件的模型。',
        overrideBadge: '已覆寫',
        ctxModalTitle: '覆寫上下文視窗',
        ctxCatalogVal: '目錄預設',
        ctxInputLabel: '自訂上下文容量（tokens）',
        ctxRangeNote: '允許範圍：1,024 – 100,000,000。僅影響 DSH 預算計算，不會提高上游限制。',
        ctxRestoreDefault: '恢復目錄預設',
        ctxSaved: '上下文視窗已儲存。',
        ctxReset: '已恢復目錄預設值。',
        expandId: '模型 ID',
        expandOwner: '所屬',
        expandModalitiesIn: '輸入模態',
        expandModalitiesOut: '輸出模態',
        expandReason: '僅預覽原因',
        expandUsage: '歷史累計呼叫',
        expandTextOnly: '僅支援文字',
        expandImageOk: '支援圖片輸入',
        credTitle: 'API Key 與連線',
        credRefLabel: '憑證鍵名',
        credStored: '已存 DSH 憑證',
        credEnv: '來自環境變數',
        credMissing: '未設定',
        credFingerprint: '指紋',
        credPlaceholder: '輸入 OpenCode Console Personal API Key…',
        credPlaceholderReplace: '輸入新金鑰以取代現有金鑰…',
        credSave: '儲存並驗證',
        credClear: '清除已存金鑰',
        credClearConfirm: '再按一次確認清除 DSH 中儲存的 API Key。',
        credReadonly: '目前行程不支援寫入 DSH 憑證，請改用環境變數。',
        credSaved: 'API Key 已儲存並完成驗證。',
        credCleared: '已清除儲存的 API Key。',
        credConsole: '開啟 OpenCode Console',
        credNote: '金鑰僅寫入宿主憑證服務，絕不回傳瀏覽器明文。',
        clearCache: '清除模型快取',
        cacheCleared: 'Go 快取已清除。',
        settingsPollingTitle: '背景更新與可靠性',
        settingsRefreshDesc: '定時輪詢唯讀的 /usage 與 /models 介面，持續累積趨勢資料且不消耗推論額度。',
        settingsTimeouts: '逾時設定',
        settingsRetry: '安全重試',
        settingsRetryDetail: '僅在未輸出內容前的暫時性錯誤（5xx / 逾時 / 斷線 / 短 429 <= 60s）最多重試 3 次（3s / 6s / 10s）。額度用盡、驗證失敗與中途斷線絕不重試。',
        subagentTitle: '子代理模型分層輔助',
        subagentDesc: 'DSH 預設在建立子代理時繼承父對話模型（snapshot-at-spawn）。可在「模型」分頁標記分層，一鍵產生 allowedModels 設定片段。',
        subagentResetTiers: '重置為建議分層',
        subagentTiersReset: '已重置為建議分層。',
        eventsTitle: '最近請求紀錄（本機）',
        eventsEmpty: '尚無請求紀錄。',
        eventTime: '時間',
        eventStatus: '狀態',
        eventOk: '成功',
        diagTitle: '診斷與本機路徑',
        lastBillingLabel: '最近計費來源',
        allowanceLabel: '最近 allowance',
        themeLight: '切換淺色主題',
        themeDark: '切換深色主題',
        copiedToast: '已複製 YAML 至剪貼簿。',
        copyFailed: '複製失敗，請手動選取複製。',
        tabEvents: '請求紀錄',
        projLimitReached: '已達上限',
        topModelStat: '{calls} 次 · {tokens} tokens · 快取 {cache}%',
        refreshModels: '更新模型清單',
        modelsRefreshed: '已更新模型清單。',
        chartModeTokens: '按 Token',
        chartModeModels: '按模型',
        tooltipTokens: '{n} tokens',
        tooltipCalls: '{n} 次呼叫',
        tooltipTokenSplit: 'Token 構成',
        tooltipModelSplit: '模型明細',
        eventsFilterAll: '全部',
        eventsFilterOk: '成功',
        eventsFilterErr: '失敗',
        eventsSearchPlaceholder: '依模型或錯誤碼篩選…',
        eventsSummary: '顯示 {shown} / {total} 筆',
        colBilling: '計費來源'
      }
    };

    /* ----------------------------------------------------------- Helpers */
    function safeStorageGet(key) {
      try {
        return typeof window !== 'undefined' ? window.localStorage?.getItem(key) : null;
      } catch {
        return null;
      }
    }

    function safeStorageSet(key, val) {
      try {
        if (typeof window !== 'undefined') window.localStorage?.setItem(key, val);
      } catch {}
    }

    function detectInitialLang() {
      const saved = safeStorageGet(LANG_KEY);
      if (saved === 'en' || saved === 'zh' || saved === 'zh-Hant') return saved;
      const nav = (typeof navigator !== 'undefined' && navigator.language) || 'en';
      if (/^zh-(tw|hk|mo|hant)/i.test(nav)) return 'zh-Hant';
      if (/^zh/i.test(nav)) return 'zh';
      return 'en';
    }

    function detectInitialTheme() {
      const saved = safeStorageGet(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      return 'auto';
    }

    function formatTokens(n) {
      const num = Number(n);
      if (!Number.isFinite(num) || num <= 0) return '0';
      if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`;
      if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
      if (num >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
      if (num >= 1_000) return `${(num / 1_000).toFixed(2)}k`;
      return String(Math.round(num));
    }

    function formatCtx(n) {
      const num = Number(n);
      if (!Number.isFinite(num) || num <= 0) return '–';
      if (num >= 1_048_576) return `${Math.round(num / 1024 / 1024)}M`;
      if (num >= 1000) return `${Math.round(num / 1000)}k`;
      return String(Math.round(num));
    }

    function formatDurationMs(ms) {
      if (!Number.isFinite(ms) || ms < 0) return '–';
      const totalMin = Math.round(ms / 60_000);
      if (totalMin < 1) return '<1m';
      if (totalMin < 60) return `${totalMin}m`;
      const hrs = Math.floor(totalMin / 60);
      const mins = totalMin % 60;
      if (hrs < 24) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
      const days = Math.floor(hrs / 24);
      const remHrs = hrs % 24;
      return remHrs > 0 ? `${days}d ${remHrs}h` : `${days}d`;
    }

    function formatLatency(ms) {
      if (!Number.isFinite(ms) || ms < 0) return '–';
      if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
      return `${Math.round(ms)}ms`;
    }

    function formatCost(cost) {
      if (typeof cost !== 'number' || !Number.isFinite(cost)) return '–';
      if (cost === 0) return '$0.00';
      if (cost < 0.01) return `$${cost.toFixed(4)}`;
      return `$${cost.toFixed(2)}`;
    }

    function formatTimeShort(ts, localeId) {
      if (!Number.isFinite(ts)) return '–';
      try {
        return new Date(ts).toLocaleString(localeId, {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
      } catch {
        return new Date(ts).toISOString().slice(5, 16).replace('T', ' ');
      }
    }

    function stateMeta(state, t) {
      switch (state) {
        case 'connected': return { tone: 'ok', label: t('stateConnected') };
        case 'checking': return { tone: 'warn', label: t('stateChecking') };
        case 'invalid-key': return { tone: 'bad', label: t('stateInvalidKey') };
        case 'no-entitlement': return { tone: 'bad', label: t('stateNoEntitlement') };
        case 'permission-policy': return { tone: 'bad', label: t('statePermission') };
        case 'redirect-blocked': return { tone: 'bad', label: t('stateRedirect') };
        case 'invalid-response': return { tone: 'bad', label: t('stateInvalidResponse') };
        case 'rate-limited': return { tone: 'warn', label: t('stateRateLimited') };
        case 'transient-error': return { tone: 'warn', label: t('stateTransient') };
        case 'disabled': return { tone: 'off', label: t('stateDisabled') };
        default: return { tone: 'off', label: t('stateUnconfigured') };
      }
    }

    /* ----------------------------------------------------------- Scoped Styles */
    const CSS = `
.ocg2-page {
  box-sizing: border-box;
  min-width: 0;
  max-width: 100%;
  width: 100%;
  overflow-x: hidden;
  --ocg2-bg: var(--dsw-alias-bg-layer-2, #f7f8fa);
  --ocg2-card: var(--dsw-alias-bg-layer-1, #ffffff);
  --ocg2-inset: var(--dsw-alias-bg-layer-2, #f4f6f9);
  --ocg2-fg: var(--dsw-alias-text-primary, #111827);
  --ocg2-fg2: var(--dsw-alias-text-secondary, #4b5563);
  --ocg2-fg3: var(--dsw-alias-text-tertiary, #6b7280);
  --ocg2-line: var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12));
  --ocg2-line-soft: var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.06));
  --ocg2-accent: #2563eb;
  --ocg2-accent2: #0891b2;
  --ocg2-primary-bg: #2563eb;
  --ocg2-primary-hover: #1d4ed8;
  --ocg2-primary-fg: #ffffff;
  --ocg2-ok: #059669;
  --ocg2-warn: #d97706;
  --ocg2-bad: #dc2626;
  --ocg2-off: #64748b;
  --ocg2-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  color: var(--ocg2-fg);
  font-size: 13px;
  line-height: 1.5;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 24px;
  border-radius: 14px;
}
/* 自帶完整面板底色與邊框，避免「淺色 DSH × 深色外掛」或「深色 DSH × 淺色外掛」文字隱形 */
.ocg2-page[data-ocg2-theme="dark"] {
  --ocg2-bg: #0b1220;
  --ocg2-card: #131c2e;
  --ocg2-inset: #0e1626;
  --ocg2-fg: #f1f5f9;
  --ocg2-fg2: #cbd5e1;
  --ocg2-fg3: #94a3b8;
  --ocg2-line: rgba(148, 163, 184, 0.24);
  --ocg2-line-soft: rgba(148, 163, 184, 0.14);
  --ocg2-accent: #38bdf8;
  --ocg2-accent2: #22d3ee;
  --ocg2-primary-bg: #2563eb;
  --ocg2-primary-hover: #3b82f6;
  --ocg2-primary-fg: #ffffff;
  --ocg2-ok: #34d399;
  --ocg2-warn: #fbbf24;
  --ocg2-bad: #f87171;
  --ocg2-off: #94a3b8;
  --ocg2-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
  background: var(--ocg2-bg);
  color: var(--ocg2-fg);
  border: 1px solid var(--ocg2-line);
  padding: 20px 20px 24px;
  box-shadow: 0 10px 28px rgba(2, 6, 23, 0.24);
  color-scheme: dark;
}
.ocg2-page[data-ocg2-theme="light"] {
  --ocg2-bg: #f6f8fb;
  --ocg2-card: #ffffff;
  --ocg2-inset: #f4f6fa;
  --ocg2-fg: #0f172a;
  --ocg2-fg2: #334155;
  --ocg2-fg3: #64748b;
  --ocg2-line: rgba(15, 23, 42, 0.12);
  --ocg2-line-soft: rgba(15, 23, 42, 0.07);
  --ocg2-accent: #2563eb;
  --ocg2-accent2: #0891b2;
  --ocg2-primary-bg: #2563eb;
  --ocg2-primary-hover: #1d4ed8;
  --ocg2-primary-fg: #ffffff;
  --ocg2-ok: #059669;
  --ocg2-warn: #d97706;
  --ocg2-bad: #dc2626;
  --ocg2-off: #64748b;
  --ocg2-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  background: var(--ocg2-bg);
  color: var(--ocg2-fg);
  border: 1px solid var(--ocg2-line);
  padding: 20px 20px 24px;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
  color-scheme: light;
}
.ocg2-page *, .ocg2-page *::before, .ocg2-page *::after { box-sizing: border-box; }
.ocg2-header {
  display: flex; align-items: flex-start; justify-content: space-between;
  gap: 12px; flex-wrap: wrap;
}
.ocg2-title-wrap { display: flex; flex-direction: column; gap: 4px; flex: 1 1 260px; min-width: 0; }
.ocg2-title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ocg2-title { font-size: 20px; font-weight: 750; letter-spacing: -0.02em; margin: 0; color: var(--ocg2-fg); }
.ocg2-subtitle { color: var(--ocg2-fg3); font-size: 12.5px; margin: 0; }
.ocg2-toolbar-right { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.ocg2-dev-banner {
  border: 1px dashed color-mix(in srgb, var(--ocg2-accent2) 65%, transparent);
  background: color-mix(in srgb, var(--ocg2-accent2) 12%, var(--ocg2-card));
  color: var(--ocg2-fg2);
  border-radius: 10px; padding: 8px 12px; font-size: 12px;
  display: flex; align-items: center; gap: 8px;
}
.ocg2-tabs {
  display: flex; gap: 4px; border-bottom: 1px solid var(--ocg2-line);
  padding-bottom: 0; overflow-x: auto; scrollbar-width: none;
}
.ocg2-tabs::-webkit-scrollbar { display: none; }
.ocg2-tab {
  border: 0; background: none; color: var(--ocg2-fg2);
  padding: 8px 14px; font-size: 13px; font-weight: 500; cursor: pointer;
  border-bottom: 2px solid transparent; margin-bottom: -1px;
  transition: color .14s ease, border-color .14s ease;
  white-space: nowrap; flex: 0 0 auto;
}
.ocg2-tab:hover { color: var(--ocg2-fg); }
.ocg2-tab.is-active {
  color: var(--ocg2-accent); font-weight: 650; border-bottom-color: var(--ocg2-accent);
}
.ocg2-card {
  background: var(--ocg2-card); border: 1px solid var(--ocg2-line);
  border-radius: 12px; padding: 15px 16px; display: flex; flex-direction: column; gap: 13px;
  box-shadow: var(--ocg2-shadow);
}
.ocg2-card-head {
  display: flex; align-items: center; justify-content: space-between;
  gap: 10px; flex-wrap: wrap;
}
.ocg2-hero-head {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: nowrap;
}
.ocg2-hero-meta {
  display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap;
  flex: 1 1 auto; min-width: 0;
}
@media (max-width: 600px) {
  .ocg2-hero-head { flex-wrap: wrap; }
}
.ocg2-card-title { font-size: 13.5px; font-weight: 650; margin: 0; color: var(--ocg2-fg); }
.ocg2-meta { font-size: 12px; color: var(--ocg2-fg3); min-width: 0; }
.ocg2-chip {
  display: inline-flex; align-items: center; gap: 5px; flex: 0 0 auto;
  padding: 2px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
  border: 1px solid var(--ocg2-line); color: var(--ocg2-fg2); white-space: nowrap;
}
.ocg2-chip-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ocg2-chip.ok { color: var(--ocg2-ok); border-color: color-mix(in srgb, var(--ocg2-ok) 45%, transparent); background: color-mix(in srgb, var(--ocg2-ok) 12%, transparent); }
.ocg2-chip.warn { color: var(--ocg2-warn); border-color: color-mix(in srgb, var(--ocg2-warn) 45%, transparent); background: color-mix(in srgb, var(--ocg2-warn) 12%, transparent); }
.ocg2-chip.bad { color: var(--ocg2-bad); border-color: color-mix(in srgb, var(--ocg2-bad) 45%, transparent); background: color-mix(in srgb, var(--ocg2-bad) 12%, transparent); }
.ocg2-chip.off { color: var(--ocg2-off); }
.ocg2-chip.info { color: var(--ocg2-accent); border-color: color-mix(in srgb, var(--ocg2-accent) 45%, transparent); background: color-mix(in srgb, var(--ocg2-accent) 12%, transparent); }
.ocg2-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px; flex: 0 0 auto;
  border: 1px solid var(--ocg2-line); background: var(--ocg2-card);
  color: var(--ocg2-fg); border-radius: 8px; padding: 5px 12px;
  font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap;
  transition: background .12s ease, border-color .12s ease, color .12s ease;
}
.ocg2-btn:hover:not(:disabled) { border-color: var(--ocg2-accent); }
.ocg2-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.ocg2-btn.primary {
  background: var(--ocg2-primary-bg); color: var(--ocg2-primary-fg);
  border-color: var(--ocg2-primary-bg); font-weight: 600;
}
.ocg2-btn.primary:hover:not(:disabled) {
  background: var(--ocg2-primary-hover); border-color: var(--ocg2-primary-hover);
}
.ocg2-btn.danger { color: var(--ocg2-bad); border-color: color-mix(in srgb, var(--ocg2-bad) 45%, transparent); }
.ocg2-btn.ghost { background: transparent; border-color: transparent; color: var(--ocg2-fg2); }
.ocg2-btn.ghost:hover:not(:disabled) { background: var(--ocg2-inset); color: var(--ocg2-fg); }
.ocg2-seg-group {
  display: inline-flex; padding: 2px; border-radius: 8px; flex: 0 0 auto;
  background: var(--ocg2-inset); border: 1px solid var(--ocg2-line-soft); gap: 2px;
}
.ocg2-seg {
  border: 0; background: transparent; color: var(--ocg2-fg2); white-space: nowrap;
  padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 500; cursor: pointer;
}
.ocg2-seg:hover { color: var(--ocg2-fg); }
.ocg2-seg.is-active {
  background: var(--ocg2-card); color: var(--ocg2-fg); font-weight: 650;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.14);
}
.ocg2-grid-3 {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px;
  align-items: stretch;
}
.ocg2-grid-4 {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;
}
@media (max-width: 720px) {
  .ocg2-grid-3, .ocg2-grid-4 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
}
.ocg2-quota-card {
  background: var(--ocg2-inset); border: 1px solid var(--ocg2-line-soft);
  border-radius: 10px; padding: 13px; display: flex; flex-direction: column;
  justify-content: space-between; gap: 8px; height: 100%; min-width: 0;
}
.ocg2-quota-top { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.ocg2-quota-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; min-width: 0; }
.ocg2-quota-label { font-size: 12px; font-weight: 600; color: var(--ocg2-fg2); white-space: nowrap; }
.ocg2-quota-pct { font-size: 22px; font-weight: 750; font-variant-numeric: tabular-nums; line-height: 1.15; }
.ocg2-quota-pct.ok { color: var(--ocg2-ok); }
.ocg2-quota-pct.warn { color: var(--ocg2-warn); }
.ocg2-quota-pct.critical { color: var(--ocg2-bad); }
.ocg2-bar-wrap {
  position: relative; height: 8px; border-radius: 999px;
  background: var(--ocg2-line); overflow: hidden;
}
.ocg2-bar-fill { height: 100%; border-radius: 999px; transition: width .25s ease; }
.ocg2-bar-fill.ok { background: linear-gradient(90deg, var(--ocg2-accent2), var(--ocg2-ok)); }
.ocg2-bar-fill.warn { background: var(--ocg2-warn); }
.ocg2-bar-fill.critical { background: var(--ocg2-bad); }
.ocg2-bar-marker {
  position: absolute; top: -1px; bottom: -1px; width: 2px;
  background: var(--ocg2-fg); opacity: 0.5;
}
.ocg2-quota-foot {
  display: flex; flex-direction: column; gap: 2px; font-size: 11.5px; color: var(--ocg2-fg3);
  min-height: 3.1em;
}
.ocg2-kpi-card {
  background: var(--ocg2-inset); border: 1px solid var(--ocg2-line-soft);
  border-radius: 10px; padding: 11px 13px; display: flex; flex-direction: column; gap: 3px;
}
.ocg2-kpi-label { font-size: 11.5px; color: var(--ocg2-fg3); white-space: nowrap; }
.ocg2-kpi-val { font-size: 19px; font-weight: 750; font-variant-numeric: tabular-nums; color: var(--ocg2-fg); }
.ocg2-top-row {
  display: flex; align-items: center; gap: 8px; font-size: 12px;
  padding: 6px 10px; border-radius: 8px; background: var(--ocg2-inset);
  border: 1px solid var(--ocg2-line-soft);
}
.ocg2-chart-box { position: relative; width: 100%; overflow: visible; }
.ocg2-chart-svg { width: 100%; height: auto; display: block; color: var(--ocg2-fg); }
.ocg2-tooltip {
  position: absolute;
  top: 6px;
  z-index: 30;
  pointer-events: none;
  min-width: 230px;
  max-width: 300px;
  background: #181c24;
  color: #f3f4f6;
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 10px;
  padding: 10px 12px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.42);
  font-size: 12px;
  line-height: 1.45;
}
.ocg2-tt-date { font-size: 12.5px; font-weight: 700; color: #f8fafc; margin-bottom: 2px; }
.ocg2-tt-total {
  display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
  font-size: 12px; color: #cbd5e1; font-variant-numeric: tabular-nums;
}
.ocg2-tt-divider { height: 1px; background: rgba(148, 163, 184, 0.2); margin: 6px 0; }
.ocg2-tt-sec { font-size: 10.5px; font-weight: 600; color: #94a3b8; margin-bottom: 3px; }
.ocg2-tt-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 11.5px; padding: 1px 0; font-variant-numeric: tabular-nums;
}
.ocg2-tt-name {
  display: inline-flex; align-items: center; gap: 6px;
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: #e2e8f0;
}
.ocg2-tt-val { color: #cbd5e1; white-space: nowrap; flex: 0 0 auto; }
.ocg2-tt-dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 auto; }
.ocg2-tt-row.is-active .ocg2-tt-name,
.ocg2-tt-row.is-active .ocg2-tt-val { color: #38bdf8; font-weight: 650; }
.ocg2-model-cell { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.ocg2-model-main { display: flex; align-items: center; gap: 5px; font-weight: 600; white-space: nowrap; }
.ocg2-model-sub { font-size: 11px; color: var(--ocg2-fg3); white-space: nowrap; }
.ocg2-legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 11.5px; color: var(--ocg2-fg3); }
.ocg2-legend-item { display: inline-flex; align-items: center; gap: 5px; }
.ocg2-legend-dot { width: 8px; height: 8px; border-radius: 2px; }
.ocg2-input, .ocg2-select {
  border: 1px solid var(--ocg2-line); background: var(--ocg2-card); color: var(--ocg2-fg);
  border-radius: 8px; padding: 5px 10px; font-size: 12.5px;
}
.ocg2-select option { background: var(--ocg2-card); color: var(--ocg2-fg); }
.ocg2-input:focus, .ocg2-select:focus {
  outline: none; border-color: var(--ocg2-accent);
}
.ocg2-table-wrap { overflow-x: auto; border: 1px solid var(--ocg2-line-soft); border-radius: 10px; }
.ocg2-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.ocg2-table th, .ocg2-table td {
  padding: 8px 10px; text-align: left; border-bottom: 1px solid var(--ocg2-line-soft);
  white-space: nowrap;
}
.ocg2-table th {
  font-weight: 600; color: var(--ocg2-fg3); background: var(--ocg2-bg);
  font-size: 11.5px;
}
.ocg2-table th.is-sort { cursor: pointer; user-select: none; }
.ocg2-table th.is-sort:hover { color: var(--ocg2-fg); }
.ocg2-num { text-align: right !important; font-variant-numeric: tabular-nums; }
.ocg2-row-click { cursor: pointer; }
.ocg2-row-click:hover td { background: color-mix(in srgb, var(--ocg2-accent) 4%, transparent); }
.ocg2-expand-td {
  background: var(--ocg2-bg); white-space: normal !important;
  font-size: 12px; color: var(--ocg2-fg2); padding: 10px 14px !important;
}
.ocg2-pill {
  display: inline-flex; padding: 1px 7px; border-radius: 999px; font-size: 11px;
  border: 1px solid var(--ocg2-line); color: var(--ocg2-fg2); margin-right: 4px;
}
.ocg2-pill.accent {
  color: var(--ocg2-accent); border-color: color-mix(in srgb, var(--ocg2-accent) 35%, transparent);
}
.ocg2-ctx-btn {
  border: 0; background: none; padding: 2px 6px; border-radius: 6px;
  color: var(--ocg2-accent); font-weight: 600; cursor: pointer;
  font-variant-numeric: tabular-nums;
}
.ocg2-ctx-btn:hover { background: color-mix(in srgb, var(--ocg2-accent) 12%, transparent); }
.ocg2-pre {
  background: var(--ocg2-bg); border: 1px solid var(--ocg2-line-soft);
  border-radius: 8px; padding: 10px 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px; line-height: 1.5; overflow-x: auto; margin: 0; white-space: pre;
}
.ocg2-toast {
  position: sticky; bottom: 8px; align-self: flex-end;
  padding: 7px 14px; border-radius: 8px; font-size: 12px; font-weight: 500;
  background: var(--ocg2-fg); color: var(--ocg2-card);
  box-shadow: 0 4px 14px rgba(0,0,0,0.2); z-index: 20;
}
.ocg2-toast.bad { background: var(--ocg2-bad); color: #fff; }
.ocg2-toast.ok { background: var(--ocg2-ok); color: #fff; }
.ocg2-alert {
  border-radius: 8px; padding: 8px 12px; font-size: 12px;
  border: 1px solid color-mix(in srgb, var(--ocg2-bad) 35%, transparent);
  background: color-mix(in srgb, var(--ocg2-bad) 8%, transparent);
  color: var(--ocg2-bad);
}
.ocg2-backdrop {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 16px;
}
.ocg2-modal {
  background: var(--ocg2-card); color: var(--ocg2-fg);
  border: 1px solid var(--ocg2-line); border-radius: 14px;
  width: 100%; max-width: 420px; padding: 18px;
  display: flex; flex-direction: column; gap: 12px;
  box-shadow: 0 18px 40px rgba(0,0,0,0.28);
}
.ocg2-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ocg2-spacer { flex: 1 1 auto; }
.ocg2-note { font-size: 12px; color: var(--ocg2-fg3); line-height: 1.5; }
.ocg2-footer {
  display: flex; justify-content: space-between; align-items: center;
  flex-wrap: wrap; gap: 8px; font-size: 11.5px; color: var(--ocg2-fg3);
  padding-top: 4px; border-top: 1px solid var(--ocg2-line-soft);
}
.ocg2-footer a { color: var(--ocg2-fg2); text-decoration: none; }
.ocg2-footer a:hover { color: var(--ocg2-accent); text-decoration: underline; }
`;

    function ensureStyles() {
      if (typeof document === 'undefined' || !document.head) return;
      let style = document.getElementById(STYLE_ID);
      if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
        document.head.appendChild(style);
      }
      if (style.textContent !== CSS) style.textContent = CSS;
    }

    const MODEL_PALETTE = [
      '#e07a5f', '#38bdf8', '#34d399', '#a78bfa',
      '#f59e0b', '#f472b6', '#22d3ee', '#60a5fa',
      '#fb7185', '#4ade80'
    ];

    function buildModelColorMap(models) {
      const map = new Map();
      const list = Array.isArray(models) ? models : [];
      list.forEach((m, idx) => {
        const id = typeof m === 'string' ? m : m?.modelId;
        if (id && !map.has(id)) {
          map.set(id, MODEL_PALETTE[map.size % MODEL_PALETTE.length]);
        }
      });
      return map;
    }

    function formatDayTitle(dayKey, localeId) {
      if (typeof dayKey !== 'string') return '';
      const parts = dayKey.split('-').map(Number);
      if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dayKey;
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      try {
        return d.toLocaleDateString(localeId, { month: 'short', day: 'numeric' });
      } catch {
        return `${parts[1]}/${parts[2]}`;
      }
    }

    /* ----------------------------------------------------------- SVG Charts */
    function TrendLineChart({ snapshots, windowKey, t, localeId }) {
      const [hoverIdx, setHoverIdx] = React.useState(null);
      const rawPoints = (Array.isArray(snapshots) ? snapshots : []).filter(
        (s) => s && typeof s[windowKey] === 'number' && Number.isFinite(s[windowKey])
      );
      let points = rawPoints;
      if (rawPoints.length >= 2) {
        const latestTs = rawPoints[rawPoints.length - 1].ts;
        const winSpanMs = windowKey === 'rolling'
          ? 6 * 3600 * 1000
          : (windowKey === 'weekly' ? 7 * 24 * 3600 * 1000 : 30 * 24 * 3600 * 1000);
        const filtered = rawPoints.filter((p) => p.ts >= latestTs - winSpanMs);
        if (filtered.length >= 2) {
          points = filtered;
        } else if (windowKey === 'rolling') {
          points = rawPoints.slice(-12);
        }
      }

      if (points.length < 2) {
        return h('div', { className: 'ocg2-note' }, t('trendEmpty'));
      }
      const W = 680;
      const H = 165;
      const pad = { top: 18, right: 16, bottom: 26, left: 38 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      const minTs = points[0].ts;
      const maxTs = points[points.length - 1].ts;
      const spanTs = Math.max(1, maxTs - minTs);
      const maxVal = Math.max(100, ...points.map((p) => p[windowKey]));

      const xOf = (ts) => pad.left + ((ts - minTs) / spanTs) * plotW;
      const yOf = (val) => pad.top + plotH - (Math.max(0, val) / maxVal) * plotH;

      const linePath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.ts).toFixed(1)},${yOf(p[windowKey]).toFixed(1)}`)
        .join(' ');
      const areaPath = `${linePath} L${xOf(maxTs).toFixed(1)},${(pad.top + plotH).toFixed(1)} L${xOf(minTs).toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;

      const sameDay = new Date(minTs).toDateString() === new Date(maxTs).toDateString();
      const fmtAxis = (ts) => {
        const d = new Date(ts);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        if (sameDay) return `${hh}:${mm}`;
        return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${hh}:${mm}`;
      };
      const lastPoint = points[points.length - 1];
      const lastY = yOf(lastPoint[windowKey]);
      const lastLabelY = lastY < pad.top + 18 ? lastY + 14 : lastY - 8;
      const yTicks = [0, 25, 50, 75, 100];

      const safeHoverIdx = hoverIdx !== null && hoverIdx >= 0 && hoverIdx < points.length ? hoverIdx : null;
      const hovered = safeHoverIdx !== null ? points[safeHoverIdx] : null;
      const hoverX = hovered ? xOf(hovered.ts) : 0;
      const hoverY = hovered ? yOf(hovered[windowKey]) : 0;
      const hoverRatio = hovered ? hoverX / W : 0;
      const tooltipStyle = hovered
        ? (hoverRatio > 0.55
            ? { right: `${Math.max(2, (1 - hoverRatio) * 100 + 2).toFixed(1)}%` }
            : { left: `${Math.max(2, hoverRatio * 100 + 2).toFixed(1)}%` })
        : null;

      return h(
        'div',
        { className: 'ocg2-chart-box' },
        h(
          'svg',
          {
            viewBox: `0 0 ${W} ${H}`,
            className: 'ocg2-chart-svg',
            role: 'img',
            'aria-label': t('trendTitle'),
            onMouseLeave: () => setHoverIdx(null)
          },
          yTicks.map((val) =>
            h(
              'g',
              { key: val },
              h('line', {
                x1: pad.left,
                x2: W - pad.right,
                y1: yOf(val),
                y2: yOf(val),
                stroke: 'currentColor',
                strokeOpacity: val === 100 ? 0.25 : 0.1,
                strokeDasharray: val === 100 ? '4 4' : undefined
              }),
              h(
                'text',
                {
                  x: pad.left - 6,
                  y: yOf(val) + 4,
                  textAnchor: 'end',
                  fontSize: 10,
                  fill: 'currentColor',
                  fillOpacity: 0.55
                },
                `${val}%`
              )
            )
          ),
          h('path', { d: areaPath, fill: 'var(--ocg2-accent)', fillOpacity: 0.14 }),
          h('path', { d: linePath, fill: 'none', stroke: 'var(--ocg2-accent)', strokeWidth: 2.5, strokeLinejoin: 'round', strokeLinecap: 'round' }),
          hovered
            ? h('line', {
                x1: hoverX, x2: hoverX, y1: pad.top, y2: pad.top + plotH,
                stroke: 'var(--ocg2-accent)', strokeWidth: 1.2, strokeDasharray: '3 3', strokeOpacity: 0.8
              })
            : null,
          hovered
            ? h('circle', {
                cx: hoverX, cy: hoverY, r: 5,
                fill: 'var(--ocg2-accent)', stroke: '#fff', strokeWidth: 2
              })
            : null,
          safeHoverIdx === null
            ? h('circle', {
                cx: xOf(lastPoint.ts), cy: lastY, r: 3.5,
                fill: 'var(--ocg2-accent)', stroke: 'var(--ocg2-card)', strokeWidth: 1.5
              })
            : null,
          safeHoverIdx === null
            ? h(
                'text',
                {
                  x: Math.min(W - pad.right, xOf(lastPoint.ts)) - 4,
                  y: lastLabelY,
                  textAnchor: 'end',
                  fontSize: 10.5,
                  fontWeight: 700,
                  fill: 'var(--ocg2-accent)'
                },
                `${lastPoint[windowKey]}%`
              )
            : null,
          points.map((p, idx) => {
            const x = xOf(p.ts);
            const left = idx === 0 ? pad.left : (xOf(points[idx - 1].ts) + x) / 2;
            const right = idx === points.length - 1 ? W - pad.right : (x + xOf(points[idx + 1].ts)) / 2;
            return h('rect', {
              key: idx,
              x: left,
              y: pad.top,
              width: Math.max(1, right - left),
              height: plotH,
              fill: 'transparent',
              onMouseEnter: () => setHoverIdx(idx)
            });
          }),
          h(
            'text',
            { x: pad.left, y: H - 6, fontSize: 10, fill: 'currentColor', fillOpacity: 0.6 },
            fmtAxis(minTs)
          ),
          h(
            'text',
            { x: W - pad.right, y: H - 6, textAnchor: 'end', fontSize: 10, fill: 'currentColor', fillOpacity: 0.6 },
            fmtAxis(maxTs)
          )
        ),
        hovered
          ? h(
              'div',
              { className: 'ocg2-tooltip', style: tooltipStyle },
              h('div', { className: 'ocg2-tt-date' }, formatTimeShort(hovered.ts, localeId)),
              h('div', { className: 'ocg2-tt-divider' }),
              [
                ['rolling', t('winRolling'), hovered.rolling],
                ['weekly', t('winWeekly'), hovered.weekly],
                ['monthly', t('winMonthly'), hovered.monthly]
              ].map(([k, lbl, val]) =>
                h(
                  'div',
                  { key: k, className: `ocg2-tt-row${windowKey === k ? ' is-active' : ''}` },
                  h('span', { className: 'ocg2-tt-name' }, lbl),
                  h('span', { className: 'ocg2-tt-val' }, typeof val === 'number' && Number.isFinite(val) ? `${val}%` : '–')
                )
              )
            )
          : null
      );
    }

    function DailyStackChart({ daily, mode = 'tokens', modelColorMap, t, localeId }) {
      const [hoverIdx, setHoverIdx] = React.useState(null);
      const rows = Array.isArray(daily) ? daily : [];
      if (rows.length === 0) {
        return h('div', { className: 'ocg2-note' }, t('noUsageData'));
      }
      const W = 680;
      const H = 175;
      const pad = { top: 14, right: 12, bottom: 26, left: 48 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      const maxTotal = Math.max(1, ...rows.map((r) => r.totalTokens || 0));
      const barSlot = plotW / rows.length;
      const barW = Math.max(6, Math.min(38, barSlot * 0.66));

      const COLORS = {
        inputTokens: '#2563eb',
        cacheReadTokens: '#059669',
        cacheWriteTokens: '#d97706',
        outputTokens: '#7c3aed'
      };
      const series = [
        ['inputTokens', t('legendInput')],
        ['cacheReadTokens', t('legendCacheRead')],
        ['cacheWriteTokens', t('legendCacheWrite')],
        ['outputTokens', t('legendOutput')]
      ];

      const colorForModel = (modelId) => {
        if (modelColorMap && modelColorMap.has(modelId)) return modelColorMap.get(modelId);
        let hash = 0;
        for (let i = 0; i < String(modelId).length; i++) {
          hash = (hash * 31 + String(modelId).charCodeAt(i)) >>> 0;
        }
        return MODEL_PALETTE[hash % MODEL_PALETTE.length];
      };

      const legendModels = [];
      if (mode === 'models') {
        const totals = new Map();
        for (const r of rows) {
          for (const m of (Array.isArray(r.models) ? r.models : [])) {
            totals.set(m.modelId, (totals.get(m.modelId) || 0) + (m.totalTokens || 0));
          }
        }
        [...totals.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .forEach(([id]) => legendModels.push(id));
      }

      const safeHoverIdx = hoverIdx !== null && hoverIdx >= 0 && hoverIdx < rows.length ? hoverIdx : null;
      const hovered = safeHoverIdx !== null ? rows[safeHoverIdx] : null;
      const hoverRatio = safeHoverIdx !== null ? ((safeHoverIdx + 0.5) * barSlot + pad.left) / W : 0;
      const tooltipStyle = hovered
        ? (hoverRatio > 0.55
            ? { right: `${Math.max(2, (1 - hoverRatio) * 100 + 3).toFixed(1)}%` }
            : { left: `${Math.max(2, hoverRatio * 100 + 3).toFixed(1)}%` })
        : null;

      return h(
        'div',
        { className: 'ocg2-chart-box' },
        h(
          'svg',
          {
            viewBox: `0 0 ${W} ${H}`,
            className: 'ocg2-chart-svg',
            role: 'img',
            'aria-label': t('dailyChartTitle'),
            onMouseLeave: () => setHoverIdx(null)
          },
          [0, 0.5, 1].map((frac) => {
            const y = pad.top + plotH * (1 - frac);
            return h(
              'g',
              { key: frac },
              h('line', {
                x1: pad.left, x2: W - pad.right, y1: y, y2: y,
                stroke: 'currentColor', strokeOpacity: 0.1
              }),
              h(
                'text',
                { x: pad.left - 6, y: y + 4, textAnchor: 'end', fontSize: 10, fill: 'currentColor', fillOpacity: 0.55 },
                formatTokens(maxTotal * frac)
              )
            );
          }),
          rows.map((r, i) => {
            const slotX = pad.left + i * barSlot;
            const x = slotX + (barSlot - barW) / 2;
            const isHovered = safeHoverIdx === i;
            let cursorY = pad.top + plotH;
            let rects;
            if (mode === 'models' && Array.isArray(r.models) && r.models.length > 0) {
              rects = r.models.map((m) => {
                const v = Number(m.totalTokens) || 0;
                if (v <= 0) return null;
                const segH = Math.max(1, (v / maxTotal) * plotH);
                cursorY -= segH;
                return h('rect', {
                  key: m.modelId, x, y: cursorY, width: barW, height: segH,
                  fill: colorForModel(m.modelId), rx: 1.5
                });
              });
            } else {
              rects = series.map(([field]) => {
                const v = Number(r[field]) || 0;
                if (v <= 0) return null;
                const segH = (v / maxTotal) * plotH;
                cursorY -= segH;
                return h('rect', {
                  key: field, x, y: cursorY, width: barW, height: Math.max(1, segH),
                  fill: COLORS[field], rx: 1.5
                });
              });
            }
            const stackTopY = Math.max(pad.top, Math.min(pad.top + plotH - 2, cursorY));
            const stackH = Math.max(2, pad.top + plotH - stackTopY);
            const showLabel = rows.length <= 10 || i === 0 || i === rows.length - 1 || i % Math.ceil(rows.length / 6) === 0;
            return h(
              'g',
              { key: r.day },
              isHovered
                ? h('rect', {
                    x: slotX + 2, y: pad.top, width: Math.max(1, barSlot - 4), height: plotH,
                    fill: 'var(--ocg2-accent)', fillOpacity: 0.08, rx: 4
                  })
                : null,
              rects,
              isHovered
                ? h('rect', {
                    x: x - 1, y: stackTopY - 1, width: barW + 2, height: stackH + 2,
                    fill: 'none', stroke: 'var(--ocg2-accent)', strokeWidth: 1.5, rx: 2.5
                  })
                : null,
              h('rect', {
                x: slotX, y: pad.top, width: barSlot, height: plotH,
                fill: 'transparent',
                onMouseEnter: () => setHoverIdx(i)
              }),
              showLabel
                ? h(
                    'text',
                    {
                      x: x + barW / 2, y: H - 6, textAnchor: 'middle',
                      fontSize: 9.5, fill: 'currentColor', fillOpacity: isHovered ? 0.95 : 0.55,
                      fontWeight: isHovered ? 700 : 400
                    },
                    r.day.slice(5)
                  )
                : null
            );
          })
        ),
        hovered
          ? h(
              'div',
              { className: 'ocg2-tooltip', style: tooltipStyle },
              h('div', { className: 'ocg2-tt-date' }, formatDayTitle(hovered.day, localeId)),
              h(
                'div',
                { className: 'ocg2-tt-total' },
                h('span', null, t('tooltipTokens', { n: Number(hovered.totalTokens || 0).toLocaleString(localeId) })),
                h('span', null, [
                  t('tooltipCalls', { n: hovered.calls || 0 }),
                  typeof hovered.cost === 'number' && Number.isFinite(hovered.cost) ? formatCost(hovered.cost) : null
                ].filter(Boolean).join(' · '))
              ),
              Array.isArray(hovered.models) && hovered.models.length > 0
                ? [
                    h('div', { key: 'md', className: 'ocg2-tt-divider' }),
                    h('div', { key: 'ms', className: 'ocg2-tt-sec' }, t('tooltipModelSplit')),
                    hovered.models.slice(0, 8).map((m) =>
                      h(
                        'div',
                        { key: m.modelId, className: 'ocg2-tt-row' },
                        h(
                          'span',
                          { className: 'ocg2-tt-name' },
                          h('span', { className: 'ocg2-tt-dot', style: { background: colorForModel(m.modelId) } }),
                          h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, m.modelId)
                        ),
                        h(
                          'span',
                          { className: 'ocg2-tt-val' },
                          [
                            formatTokens(m.totalTokens),
                            t('tooltipCalls', { n: m.calls || 0 }),
                            typeof m.cost === 'number' && Number.isFinite(m.cost) ? formatCost(m.cost) : null
                          ].filter(Boolean).join(' · ')
                        )
                      )
                    )
                  ]
                : null,
              h('div', { className: 'ocg2-tt-divider' }),
              h('div', { className: 'ocg2-tt-sec' }, t('tooltipTokenSplit')),
              series.map(([field, label]) =>
                h(
                  'div',
                  { key: field, className: 'ocg2-tt-row' },
                  h(
                    'span',
                    { className: 'ocg2-tt-name' },
                    h('span', { className: 'ocg2-tt-dot', style: { background: COLORS[field] } }),
                    label
                  ),
                  h('span', { className: 'ocg2-tt-val' }, formatTokens(hovered[field] || 0))
                )
              )
            )
          : null,
        h(
          'div',
          { className: 'ocg2-legend', style: { marginTop: '6px' } },
          mode === 'models' && legendModels.length > 0
            ? legendModels.map((modelId) =>
                h(
                  'span',
                  { key: modelId, className: 'ocg2-legend-item' },
                  h('span', { className: 'ocg2-legend-dot', style: { background: colorForModel(modelId) } }),
                  modelId
                )
              )
            : series.map(([field, label]) =>
                h(
                  'span',
                  { key: field, className: 'ocg2-legend-item' },
                  h('span', { className: 'ocg2-legend-dot', style: { background: COLORS[field] } }),
                  label
                )
              )
        )
      );
    }

    /* ----------------------------------------------------------- Main Page */
    function SettingsPage() {
      const [lang, setLang] = React.useState(detectInitialLang);
      const [theme, setTheme] = React.useState(detectInitialTheme);
      const [tab, setTab] = React.useState('overview');
      const [range, setRange] = React.useState(() => {
        const saved = safeStorageGet(RANGE_KEY);
        return ['today', '7d', '30d', 'all'].includes(saved) ? saved : '7d';
      });
      const [trendWin, setTrendWin] = React.useState('rolling');
      const [status, setStatus] = React.useState(null);
      const [loading, setLoading] = React.useState(true);
      const [loadErr, setLoadErr] = React.useState('');
      const [busy, setBusy] = React.useState('');
      const [toast, setToast] = React.useState(null);

      // Models tab state
      const [modelFilter, setModelFilter] = React.useState('all');
      const [capFilter, setCapFilter] = React.useState('all');
      const [search, setSearch] = React.useState('');
      const [expandedModel, setExpandedModel] = React.useState(null);
      const [ctxModal, setCtxModal] = React.useState(null);
      const [ctxInput, setCtxInput] = React.useState('');

      // Usage tab state
      const [chartMode, setChartMode] = React.useState('tokens');
      const [usageSort, setUsageSort] = React.useState({ key: 'totalTokens', dir: 'desc' });
      const [confirmClearLedger, setConfirmClearLedger] = React.useState(false);

      // Events tab state
      const [eventsFilter, setEventsFilter] = React.useState('all');
      const [eventsSearch, setEventsSearch] = React.useState('');

      // Settings tab state
      const [keyInput, setKeyInput] = React.useState('');
      const [confirmClearKey, setConfirmClearKey] = React.useState(false);
      const [yamlCopied, setYamlCopied] = React.useState(false);

      const dict = COPY[lang] || COPY.en;
      const t = (key, vars = null) => {
        let str = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : (COPY.en[key] ?? key);
        if (vars && typeof vars === 'object') {
          for (const [k, v] of Object.entries(vars)) {
            str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
          }
        }
        return str;
      };

      const localeId = lang === 'zh-Hant' ? 'zh-TW' : (lang === 'zh' ? 'zh-CN' : 'en-US');

      const showToast = (text, tone = 'ok') => {
        setToast({ text, tone });
      };

      React.useEffect(() => {
        ensureStyles();
      }, []);

      React.useEffect(() => {
        if (!toast) return undefined;
        const id = setTimeout(() => setToast(null), 3200);
        return () => clearTimeout(id);
      }, [toast]);

      const fetchStatus = React.useCallback(async (nextRange = range) => {
        try {
          const res = await fetch(`${API}/status?range=${encodeURIComponent(nextRange)}`, {
            cache: 'no-store'
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          if (!data.ok) throw new Error(data.message || data.error || 'Failed');
          setStatus(data.status);
          setLoadErr('');
        } catch (err) {
          setLoadErr(err?.message || t('loadError'));
        } finally {
          setLoading(false);
        }
      }, [range]);

      React.useEffect(() => {
        void fetchStatus(range);
      }, [range, fetchStatus]);

      const callAction = async (busyId, path, opts = {}) => {
        setBusy(busyId);
        try {
          const res = await fetch(`${API}/${path}`, {
            method: opts.method || 'POST',
            headers: opts.body !== undefined ? { 'content-type': 'application/json' } : undefined,
            body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
            cache: 'no-store'
          });
          const data = await res.json();
          if (data?.status) setStatus(data.status);
          if (!res.ok || data?.ok === false) {
            showToast(data?.message || data?.error || `HTTP ${res.status}`, 'bad');
            return false;
          }
          if (opts.successMsg) showToast(opts.successMsg, 'ok');
          return true;
        } catch (err) {
          showToast(err?.message || 'Request failed', 'bad');
          return false;
        } finally {
          setBusy('');
        }
      };

      const switchLang = (next) => {
        setLang(next);
        safeStorageSet(LANG_KEY, next);
      };

      const toggleTheme = () => {
        const next = theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        safeStorageSet(THEME_KEY, next);
      };

      const switchRange = (next) => {
        setRange(next);
        safeStorageSet(RANGE_KEY, next);
      };

      const go = status?.go || {};
      const analytics = go.analytics || {};
      const totals = analytics.totals || {};
      const projections = analytics.projections || {};
      const previewModels = Array.isArray(go.previewModels) ? go.previewModels : [];
      const cred = go.credential || {};
      const stateInfo = stateMeta(go.connectionState, t);
      const modelColorMap = buildModelColorMap(analytics.models);

      /* --------------------------------------------------- Tab 1: Overview */
      const renderQuotaCard = (key, label) => {
        const proj = projections[key] || {};
        const available = proj.available === true;
        const pct = available ? proj.percent : 0;
        const fillW = available ? Math.min(100, Math.max(pct, pct > 0 ? 2 : 0)) : 0;
        const pace = available ? (proj.paceStatus || 'ok') : 'ok';
        const paceLabel = pace === 'critical' ? t('projCritical') : (pace === 'warn' ? t('projWarn') : t('projSafe'));

        return h(
          'div',
          { key, className: 'ocg2-quota-card' },
          h(
            'div',
            { className: 'ocg2-quota-top' },
            h(
              'div',
              { className: 'ocg2-quota-head' },
              h('span', { className: 'ocg2-quota-label' }, label),
              available
                ? h('span', { className: `ocg2-chip ${pace === 'critical' ? 'bad' : (pace === 'warn' ? 'warn' : 'ok')}` }, paceLabel)
                : null
            ),
            h(
              'div',
              { className: 'ocg2-quota-head' },
              h('span', { className: `ocg2-quota-pct ${pace}` }, available ? `${pct}%` : '–'),
              available ? h('span', { className: 'ocg2-meta' }, t('remainingPct', { p: proj.remainingPercent })) : null
            ),
            h(
              'div',
              { className: 'ocg2-bar-wrap' },
              h('div', { className: `ocg2-bar-fill ${pace}`, style: { width: `${fillW}%` } }),
              available && Number.isFinite(proj.elapsedPercent)
                ? h('div', {
                    className: 'ocg2-bar-marker',
                    style: { left: `${Math.min(100, Math.max(0, proj.elapsedPercent))}%` },
                    title: `${proj.elapsedPercent}%`
                  })
                : null
            )
          ),
          h(
            'div',
            { className: 'ocg2-quota-foot' },
            h('span', null, available
              ? (proj.remainingMs !== null ? t('resetsIn', { t: formatDurationMs(proj.remainingMs) }) : t('resetUnknown'))
              : t('resetUnknown')),
            available && proj.ratePerHour !== null
              ? (proj.ratePerHour === 0
                  ? h('span', null, t('projFlat'))
                  : h('span', null, `${t('rateHour', { r: proj.ratePerHour })} · ${proj.method === 'snapshots' ? t('projMethodSnap') : t('projMethodElapsed')}`))
              : h('span', null, t('projNoRate')),
            available && pct >= 100
              ? h('span', { style: { color: 'var(--ocg2-bad)', fontWeight: 600 } }, t('projLimitReached'))
              : (available && proj.willExceedBeforeReset && proj.etaToLimitMs !== null
                  ? h('span', { style: { color: 'var(--ocg2-bad)', fontWeight: 600 } }, t('projExceed', { t: formatDurationMs(proj.etaToLimitMs) }))
                  : (available && proj.projectedEndPercent !== null && proj.ratePerHour > 0
                      ? h('span', null, t('projEnd', { p: proj.projectedEndPercent }))
                      : null))
          )
        );
      };

      const renderOverview = () => {
        const topModels = (Array.isArray(analytics.models) ? analytics.models : []).slice(0, 3);
        return [
          h(
            'div',
            { key: 'hero', className: 'ocg2-card' },
            h(
              'div',
              { className: 'ocg2-hero-head' },
              h(
                'div',
                { className: 'ocg2-hero-meta' },
                h('span', { className: `ocg2-chip ${stateInfo.tone}` },
                  h('span', { className: 'ocg2-chip-dot' }),
                  stateInfo.label
                ),
                h('span', { className: 'ocg2-meta' }, `${t('providerLabel')}: ${go.providerId || status?.providerId || '–'}`),
                h('span', { className: 'ocg2-meta' }, `${t('lastSync')}: ${go.checkedAt ? formatTimeShort(go.checkedAt, localeId) : t('neverSynced')}`),
                h('span', { className: 'ocg2-meta' },
                  `${t('autoRefreshLabel')}: ${(go.settings?.autoRefreshMinutes || 0) > 0
                    ? t('autoRefreshEvery', { m: go.settings.autoRefreshMinutes })
                    : t('autoRefreshOff')}`
                )
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ocg2-btn primary',
                  disabled: busy !== '',
                  onClick: () => callAction('refresh', `go/refresh?range=${encodeURIComponent(range)}`)
                },
                busy === 'refresh' ? t('refreshing') : t('refresh')
              )
            ),
            go.error?.message ? h('div', { className: 'ocg2-alert' }, go.error.message) : null,
            h(
              'div',
              { className: 'ocg2-grid-3' },
              renderQuotaCard('rolling', t('winRolling')),
              renderQuotaCard('weekly', t('winWeekly')),
              renderQuotaCard('monthly', t('winMonthly'))
            )
          ),
          h(
            'div',
            { key: 'trend', className: 'ocg2-card' },
            h(
              'div',
              { className: 'ocg2-card-head' },
              h(
                'div',
                { className: 'ocg2-row' },
                h('h3', { className: 'ocg2-card-title' }, t('trendTitle')),
                h('span', { className: 'ocg2-meta' }, t('trendPoints', { n: analytics.snapshotCount || 0 }))
              ),
              h(
                'div',
                { className: 'ocg2-seg-group' },
                [['rolling', '5h'], ['weekly', '7D'], ['monthly', '1M']].map(([k, lbl]) =>
                  h('button', {
                    key: k, type: 'button',
                    className: `ocg2-seg${trendWin === k ? ' is-active' : ''}`,
                    onClick: () => setTrendWin(k)
                  }, lbl)
                )
              )
            ),
            h(TrendLineChart, { snapshots: analytics.snapshots, windowKey: trendWin, t, localeId })
          ),
          h(
            'div',
            { key: 'kpi', className: 'ocg2-card' },
            h(
              'div',
              { className: 'ocg2-card-head' },
              h('h3', { className: 'ocg2-card-title' }, t('kpiTitle', { range: range === 'today' ? t('rangeToday') : (range === 'all' ? t('rangeAll') : range.toUpperCase()) })),
              h(
                'div',
                { className: 'ocg2-seg-group' },
                [['today', t('rangeToday')], ['7d', t('range7d')], ['30d', t('range30d')], ['all', t('rangeAll')]].map(([r, lbl]) =>
                  h('button', {
                    key: r, type: 'button',
                    className: `ocg2-seg${range === r ? ' is-active' : ''}`,
                    onClick: () => switchRange(r)
                  }, lbl)
                )
              )
            ),
            h(
              'div',
              { className: 'ocg2-grid-4' },
              h('div', { className: 'ocg2-kpi-card' },
                h('span', { className: 'ocg2-kpi-label' }, t('kpiCalls')),
                h('span', { className: 'ocg2-kpi-val' }, String(totals.calls || 0))
              ),
              h('div', { className: 'ocg2-kpi-card' },
                h('span', { className: 'ocg2-kpi-label' }, t('kpiTokens')),
                h('span', { className: 'ocg2-kpi-val' }, formatTokens(totals.totalTokens || 0))
              ),
              h('div', { className: 'ocg2-kpi-card' },
                h('span', { className: 'ocg2-kpi-label' }, t('kpiCacheRate')),
                h('span', { className: 'ocg2-kpi-val' }, `${totals.cacheHitRate || 0}%`)
              ),
              h('div', { className: 'ocg2-kpi-card' },
                h('span', { className: 'ocg2-kpi-label' }, t('kpiCost')),
                h('span', { className: 'ocg2-kpi-val' }, totals.hasCost ? formatCost(totals.cost) : '–')
              )
            ),
            topModels.length > 0
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
                  h('div', { className: 'ocg2-meta', style: { fontWeight: 600 } }, t('topModelsTitle')),
                  topModels.map((m) =>
                    h(
                      'div',
                      { key: m.modelId, className: 'ocg2-top-row' },
                      h('span', { style: { fontWeight: 600 } }, m.modelId),
                      h('span', { className: 'ocg2-spacer' }),
                      h('span', { className: 'ocg2-meta' }, t('topModelStat', { calls: m.calls, tokens: formatTokens(m.totalTokens), cache: m.cacheHitRate }))
                    )
                  )
                )
              : h('div', { className: 'ocg2-note' }, t('noUsageData'))
          )
        ];
      };

      /* --------------------------------------------------- Tab 2: Usage */
      const renderUsage = () => {
        const rawModels = Array.isArray(analytics.models) ? analytics.models : [];
        const sorted = [...rawModels].sort((a, b) => {
          const av = a[usageSort.key] ?? -1;
          const bv = b[usageSort.key] ?? -1;
          if (typeof av === 'string' && typeof bv === 'string') {
            return usageSort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
          }
          return usageSort.dir === 'asc' ? (av - bv) : (bv - av);
        });

        const toggleSort = (key) => {
          setUsageSort((prev) =>
            prev.key === key
              ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
              : { key, dir: 'desc' }
          );
        };

        const sortArrow = (key) => (usageSort.key === key ? (usageSort.dir === 'desc' ? ' ↓' : ' ↑') : '');

        const handleExport = async () => {
          try {
            const res = await fetch(`${API}/go/ledger/export`, { cache: 'no-store' });
            const data = await res.json();
            const blob = new Blob([JSON.stringify(data.ledger || data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `opencode-go-usage-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          } catch (err) {
            showToast(err?.message || 'Export failed', 'bad');
          }
        };

        return [
          h(
            'div',
            { key: 'u-daily', className: 'ocg2-card' },
            h(
              'div',
              { className: 'ocg2-card-head' },
              h('h3', { className: 'ocg2-card-title' }, t('dailyChartTitle')),
              h(
                'div',
                { className: 'ocg2-row' },
                h(
                  'div',
                  { className: 'ocg2-seg-group' },
                  [['tokens', t('chartModeTokens')], ['models', t('chartModeModels')]].map(([cm, lbl]) =>
                    h('button', {
                      key: cm, type: 'button',
                      className: `ocg2-seg${chartMode === cm ? ' is-active' : ''}`,
                      onClick: () => setChartMode(cm)
                    }, lbl)
                  )
                ),
                h(
                  'div',
                  { className: 'ocg2-seg-group' },
                  [['today', t('rangeToday')], ['7d', t('range7d')], ['30d', t('range30d')], ['all', t('rangeAll')]].map(([r, lbl]) =>
                    h('button', {
                      key: r, type: 'button',
                      className: `ocg2-seg${range === r ? ' is-active' : ''}`,
                      onClick: () => switchRange(r)
                    }, lbl)
                  )
                )
              )
            ),
            h(DailyStackChart, { daily: analytics.daily, mode: chartMode, modelColorMap, t, localeId })
          ),
          h(
            'div',
            { key: 'u-models', className: 'ocg2-card' },
            h(
              'div',
              { className: 'ocg2-card-head' },
              h('h3', { className: 'ocg2-card-title' }, t('modelUsageTitle')),
              h(
                'div',
                { className: 'ocg2-row' },
                h('button', { type: 'button', className: 'ocg2-btn', onClick: handleExport }, t('exportLedger')),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ocg2-btn danger',
                    disabled: busy !== '',
                    onClick: async () => {
                      if (!confirmClearLedger) {
                        setConfirmClearLedger(true);
                        showToast(t('clearLedgerConfirm'), 'bad');
                        return;
                      }
                      setConfirmClearLedger(false);
                      await callAction('clearLedger', `go/ledger/clear?range=${encodeURIComponent(range)}`, {
                        successMsg: t('ledgerCleared')
                      });
                    }
                  },
                  confirmClearLedger ? t('reset') : t('clearLedger')
                )
              )
            ),
            sorted.length > 0
              ? h(
                  'div',
                  { className: 'ocg2-table-wrap' },
                  h(
                    'table',
                    { className: 'ocg2-table' },
                    h(
                      'thead',
                      null,
                      h(
                        'tr',
                        null,
                        h('th', { className: 'is-sort', onClick: () => toggleSort('modelId') }, t('colModel') + sortArrow('modelId')),
                        h('th', { className: 'ocg2-num is-sort', onClick: () => toggleSort('calls') }, t('colCalls') + sortArrow('calls')),
                        h('th', { className: 'ocg2-num' }, t('colInput')),
                        h('th', { className: 'ocg2-num' }, t('colCacheRead')),
                        h('th', { className: 'ocg2-num' }, t('colCacheWrite')),
                        h('th', { className: 'ocg2-num' }, t('colOutput')),
                        h('th', { className: 'ocg2-num' }, t('colReasoning')),
                        h('th', { className: 'ocg2-num is-sort', onClick: () => toggleSort('totalTokens') }, t('colTotal') + sortArrow('totalTokens')),
                        h('th', { className: 'ocg2-num is-sort', onClick: () => toggleSort('cacheHitRate') }, t('colCachePct') + sortArrow('cacheHitRate')),
                        h('th', { className: 'ocg2-num' }, t('colSuccess')),
                        h('th', { className: 'ocg2-num is-sort', onClick: () => toggleSort('avgLatencyMs') }, t('colLatency') + sortArrow('avgLatencyMs')),
                        h('th', { className: 'ocg2-num is-sort', onClick: () => toggleSort('cost') }, t('colCost') + sortArrow('cost'))
                      )
                    ),
                    h(
                      'tbody',
                      null,
                      sorted.map((m) =>
                        h(
                          'tr',
                          { key: m.modelId },
                          h('td', { style: { fontWeight: 600 } }, m.modelId),
                          h('td', { className: 'ocg2-num' }, String(m.calls)),
                          h('td', { className: 'ocg2-num' }, formatTokens(m.inputTokens)),
                          h('td', { className: 'ocg2-num' }, formatTokens(m.cacheReadTokens)),
                          h('td', { className: 'ocg2-num' }, formatTokens(m.cacheWriteTokens)),
                          h('td', { className: 'ocg2-num' }, formatTokens(m.outputTokens)),
                          h('td', { className: 'ocg2-num' }, formatTokens(m.reasoningTokens)),
                          h('td', { className: 'ocg2-num', style: { fontWeight: 600 } }, formatTokens(m.totalTokens)),
                          h('td', { className: 'ocg2-num' }, `${m.cacheHitRate}%`),
                          h('td', { className: 'ocg2-num' }, `${m.successRate}%`),
                          h('td', { className: 'ocg2-num' }, formatLatency(m.avgLatencyMs)),
                          h('td', { className: 'ocg2-num' }, formatCost(m.cost))
                        )
                      )
                    )
                  )
                )
              : h('div', { className: 'ocg2-note' }, t('noUsageData')),
            h('div', { className: 'ocg2-note' }, t('usageBoundary'))
          )
        ];
      };

      /* --------------------------------------------------- Tab 3: Models */
      const renderModels = () => {
        const q = search.trim().toLowerCase();
        const filtered = previewModels.filter((m) => {
          if (modelFilter === 'picker' && !m.pickerPublished) return false;
          if (modelFilter === 'preview' && m.pickerEligible) return false;
          if (capFilter === 'tools' && m.capabilities?.toolCall !== true) return false;
          if (capFilter === 'reasoning' && m.capabilities?.reasoning !== true) return false;
          if (capFilter === 'image' && !m.modalities?.input?.some?.((x) => x === 'image' || String(x).startsWith('image/'))) return false;
          if (q) {
            const hay = `${m.id} ${m.name || ''} ${m.ownedBy || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        const eligibleFilteredIds = filtered.filter((m) => m.pickerEligible).map((m) => m.id);
        const pickerCount = previewModels.filter((m) => m.pickerPublished).length;
        const previewOnlyCount = previewModels.filter((m) => !m.pickerEligible).length;

        const openContextModal = (m) => {
          setCtxModal(m);
          setCtxInput(String(m.effectiveContextWindow || m.catalogContextWindow || ''));
        };

        return h(
          'div',
          { className: 'ocg2-card' },
          h(
            'div',
            { className: 'ocg2-card-head' },
            h(
              'div',
              { className: 'ocg2-seg-group' },
              [
                ['all', `${t('filterAll')} (${previewModels.length})`],
                ['picker', `${t('filterPicker')} (${pickerCount})`],
                ['preview', `${t('filterPreview')} (${previewOnlyCount})`]
              ].map(([k, lbl]) =>
                h('button', {
                  key: k, type: 'button',
                  className: `ocg2-seg${modelFilter === k ? ' is-active' : ''}`,
                  onClick: () => setModelFilter(k)
                }, lbl)
              )
            ),
            h(
              'div',
              { className: 'ocg2-row' },
              h(
                'div',
                { className: 'ocg2-seg-group' },
                [
                  ['all', t('filterAll')],
                  ['tools', t('capTools')],
                  ['reasoning', t('capReasoning')],
                  ['image', t('capImage')]
                ].map(([k, lbl]) =>
                  h('button', {
                    key: k, type: 'button',
                    className: `ocg2-seg${capFilter === k ? ' is-active' : ''}`,
                    onClick: () => setCapFilter(k)
                  }, lbl)
                )
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ocg2-btn primary',
                  disabled: busy !== '',
                  onClick: () => callAction('refreshModels', `go/refresh?range=${encodeURIComponent(range)}`, {
                    successMsg: t('modelsRefreshed')
                  })
                },
                busy === 'refreshModels' ? t('refreshing') : t('refreshModels')
              )
            )
          ),
          h(
            'div',
            { className: 'ocg2-row' },
            h('input', {
              type: 'search',
              className: 'ocg2-input',
              style: { flex: '1 1 220px' },
              placeholder: t('searchPlaceholder'),
              value: search,
              onChange: (e) => setSearch(e.target.value)
            }),
            h(
              'button',
              {
                type: 'button',
                className: 'ocg2-btn',
                disabled: busy !== '' || eligibleFilteredIds.length === 0,
                onClick: () => callAction('batchOn', 'go/picker', { body: { modelIds: eligibleFilteredIds, shown: true } })
              },
              t('batchSelect')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ocg2-btn',
                disabled: busy !== '' || eligibleFilteredIds.length === 0,
                onClick: () => callAction('batchOff', 'go/picker', { body: { modelIds: eligibleFilteredIds, shown: false } })
              },
              t('batchDeselect')
            ),
            go.picker?.mode === 'manual'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ocg2-btn ghost',
                    disabled: busy !== '',
                    onClick: () => callAction('pickerAuto', 'go/picker', { body: { mode: 'auto' } })
                  },
                  t('batchAuto')
                )
              : null
          ),
          previewModels.length === 0
            ? h('div', { className: 'ocg2-note' }, t('modelsEmpty'))
            : (filtered.length === 0
                ? h('div', { className: 'ocg2-note' }, t('modelsNoMatch'))
                : h(
                    'div',
                    { className: 'ocg2-table-wrap' },
                    h(
                      'table',
                      { className: 'ocg2-table' },
                      h(
                        'thead',
                        null,
                        h(
                          'tr',
                          null,
                          h('th', null, t('colPicker')),
                          h('th', null, t('colModel')),
                          h('th', { className: 'ocg2-num' }, t('colContext')),
                          h('th', { className: 'ocg2-num' }, t('colOutputCap')),
                          h('th', null, t('colCaps')),
                          h('th', null, t('colTier'))
                        )
                      ),
                      filtered.map((m) => {
                        const isOpen = expandedModel === m.id;
                        const isShown = go.picker?.mode !== 'manual'
                          ? m.pickerEligible
                          : (Array.isArray(go.picker?.shown) && go.picker.shown.includes(m.id));
                        const hasOverride = Number.isSafeInteger(m.contextOverride);
                        const caps = [];
                        if (m.capabilities?.toolCall === true) caps.push(t('capTools'));
                        if (m.capabilities?.reasoning === true) caps.push(t('capReasoning'));
                        if (m.pickerImageSupported === true || m.modalities?.input?.some?.((x) => x === 'image' || String(x).startsWith('image/'))) caps.push(t('capImage'));

                        return h(
                          'tbody',
                          { key: m.id },
                          h(
                            'tr',
                            {
                              className: 'ocg2-row-click',
                              onClick: () => setExpandedModel((prev) => (prev === m.id ? null : m.id))
                            },
                            h(
                              'td',
                              { onClick: (e) => e.stopPropagation() },
                              h('input', {
                                type: 'checkbox',
                                checked: Boolean(m.pickerEligible && isShown),
                                disabled: !m.pickerEligible || busy !== '',
                                'aria-label': m.id,
                                onChange: () => callAction(`pick:${m.id}`, 'go/picker', {
                                  body: { modelId: m.id, shown: !isShown }
                                })
                              })
                            ),
                            h(
                              'td',
                              null,
                              h(
                                'div',
                                { className: 'ocg2-model-cell' },
                                h(
                                  'div',
                                  { className: 'ocg2-model-main' },
                                  h('span', { style: { opacity: 0.6 } }, isOpen ? '▾' : '▸'),
                                  h('span', null, m.name || m.id),
                                  !m.pickerEligible
                                    ? h('span', { className: 'ocg2-pill' }, t('filterPreview'))
                                    : null
                                ),
                                m.name && m.name !== m.id
                                  ? h('span', { className: 'ocg2-model-sub' }, m.id)
                                  : null
                              )
                            ),
                            h(
                              'td',
                              { className: 'ocg2-num', onClick: (e) => e.stopPropagation() },
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'ocg2-ctx-btn',
                                  onClick: () => openContextModal(m)
                                },
                                formatCtx(m.effectiveContextWindow || m.catalogContextWindow),
                                hasOverride ? h('span', { className: 'ocg2-pill accent', style: { marginLeft: '4px' } }, t('overrideBadge')) : null
                              )
                            ),
                            h('td', { className: 'ocg2-num' }, formatCtx(m.limit?.output)),
                            h(
                              'td',
                              null,
                              caps.length > 0
                                ? caps.map((c) => h('span', { key: c, className: 'ocg2-pill' }, c))
                                : '–'
                            ),
                            h(
                              'td',
                              { onClick: (e) => e.stopPropagation() },
                              h(
                                'select',
                                {
                                  className: 'ocg2-select',
                                  style: { padding: '2px 6px', fontSize: '11.5px' },
                                  value: m.subagentTier || 'none',
                                  disabled: !m.pickerEligible || busy !== '',
                                  'aria-label': `${m.id} tier`,
                                  onChange: (e) => callAction(`tier:${m.id}`, 'go/tiers', {
                                    body: { modelId: m.id, tier: e.target.value }
                                  })
                                },
                                h('option', { value: 'none' }, t('tierNone')),
                                h('option', { value: 'light' }, t('tierLight')),
                                h('option', { value: 'standard' }, t('tierStandard')),
                                h('option', { value: 'reasoning' }, t('tierReasoning'))
                              )
                            )
                          ),
                          isOpen
                            ? h(
                                'tr',
                                null,
                                h(
                                  'td',
                                  { colSpan: 6, className: 'ocg2-expand-td' },
                                  h(
                                    'div',
                                    { className: 'ocg2-row', style: { gap: '16px' } },
                                    h('span', null, `${t('expandId')}: ${m.id}`),
                                    m.ownedBy ? h('span', null, `${t('expandOwner')}: ${m.ownedBy}`) : null,
                                    Array.isArray(m.modalities?.input) ? h('span', null, `${t('expandModalitiesIn')}: ${m.modalities.input.join(', ')}`) : null,
                                    Array.isArray(m.modalities?.output) ? h('span', null, `${t('expandModalitiesOut')}: ${m.modalities.output.join(', ')}`) : null,
                                    h('span', null, m.pickerImageSupported ? t('expandImageOk') : t('expandTextOnly'))
                                  ),
                                  Array.isArray(m.pickerReasons) && m.pickerReasons.length > 0
                                    ? h('div', { style: { marginTop: '4px', color: 'var(--ocg2-warn)' } }, `${t('expandReason')}: ${m.pickerReasons.join(' · ')}`)
                                    : null,
                                  m.usageSummary
                                    ? h('div', { style: { marginTop: '4px' } },
                                        `${t('expandUsage')}: ${m.usageSummary.calls} calls · ${formatTokens(m.usageSummary.totalTokens)} tokens · ${m.usageSummary.cacheHitRate}% cache · ${formatCost(m.usageSummary.cost)}`
                                      )
                                    : null
                                )
                              )
                            : null
                        );
                      })
                    )
                  ))
        );
      };

      /* --------------------------------------------------- Tab 4: Events */
      const renderEvents = () => {
        const allEvents = Array.isArray(analytics.recentEvents) ? analytics.recentEvents : [];
        const q = eventsSearch.trim().toLowerCase();
        const filteredEvents = allEvents.filter((ev) => {
          if (eventsFilter === 'ok' && !ev.ok) return false;
          if (eventsFilter === 'err' && ev.ok) return false;
          if (q) {
            const hay = `${ev.modelId || ''} ${ev.errorCode || ''} ${ev.billingSource || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        return h(
          'div',
          { className: 'ocg2-card' },
          h(
            'div',
            { className: 'ocg2-card-head' },
            h(
              'div',
              { className: 'ocg2-row' },
              h('h3', { className: 'ocg2-card-title' }, t('eventsTitle')),
              h('span', { className: 'ocg2-meta' }, t('eventsSummary', { shown: filteredEvents.length, total: allEvents.length }))
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ocg2-btn',
                disabled: busy !== '',
                onClick: () => void fetchStatus(range)
              },
              t('refresh')
            )
          ),
          h(
            'div',
            { className: 'ocg2-row' },
            h(
              'div',
              { className: 'ocg2-seg-group' },
              [
                ['all', t('eventsFilterAll')],
                ['ok', t('eventsFilterOk')],
                ['err', t('eventsFilterErr')]
              ].map(([k, lbl]) =>
                h('button', {
                  key: k, type: 'button',
                  className: `ocg2-seg${eventsFilter === k ? ' is-active' : ''}`,
                  onClick: () => setEventsFilter(k)
                }, lbl)
              )
            ),
            h('input', {
              type: 'search',
              className: 'ocg2-input',
              style: { flex: '1 1 220px' },
              placeholder: t('eventsSearchPlaceholder'),
              value: eventsSearch,
              onChange: (e) => setEventsSearch(e.target.value)
            })
          ),
          filteredEvents.length > 0
            ? h(
                'div',
                { className: 'ocg2-table-wrap' },
                h(
                  'table',
                  { className: 'ocg2-table' },
                  h(
                    'thead',
                    null,
                    h(
                      'tr',
                      null,
                      h('th', null, t('eventTime')),
                      h('th', null, t('colModel')),
                      h('th', null, t('eventStatus')),
                      h('th', { className: 'ocg2-num' }, t('colLatency')),
                      h('th', { className: 'ocg2-num' }, t('colTotal')),
                      h('th', { className: 'ocg2-num' }, t('colCost')),
                      h('th', null, t('colBilling'))
                    )
                  ),
                  h(
                    'tbody',
                    null,
                    filteredEvents.map((ev, i) =>
                      h(
                        'tr',
                        { key: `${ev.ts}-${i}` },
                        h('td', null, formatTimeShort(ev.ts, localeId)),
                        h('td', { style: { fontWeight: 600 } }, ev.modelId),
                        h('td', null,
                          ev.ok
                            ? h('span', { className: 'ocg2-chip ok' }, t('eventOk'))
                            : h('span', { className: 'ocg2-chip bad' }, ev.errorCode || 'ERROR')
                        ),
                        h('td', { className: 'ocg2-num' }, formatLatency(ev.durationMs)),
                        h('td', { className: 'ocg2-num' }, formatTokens(ev.totalTokens)),
                        h('td', { className: 'ocg2-num' }, formatCost(ev.cost)),
                        h('td', { className: 'ocg2-meta' }, ev.billingSource || '–')
                      )
                    )
                  )
                )
              )
            : h('div', { className: 'ocg2-note' }, t('eventsEmpty'))
        );
      };

      /* --------------------------------------------------- Tab 5: Settings */
      const renderSettings = () => {
        const refreshOptions = Array.isArray(status?.allowedRefreshMinutes)
          ? status.allowedRefreshMinutes
          : [0, 5, 15, 30, 60];
        const subagentYaml = go.subagent?.yaml || '';
        const hasDshCred = cred.present && cred.source === 'dsh-credentials';

        const copyYaml = async () => {
          try {
            if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(subagentYaml);
              setYamlCopied(true);
              showToast(t('copiedToast'), 'ok');
              setTimeout(() => setYamlCopied(false), 2000);
            } else {
              throw new Error('Clipboard unavailable');
            }
          } catch {
            showToast(t('copyFailed'), 'bad');
          }
        };

        return [
          h(
            'div',
            { key: 's-cred', className: 'ocg2-card' },
            h(
              'div',
              { className: 'ocg2-card-head' },
              h('h3', { className: 'ocg2-card-title' }, t('credTitle')),
              h(
                'div',
                { className: 'ocg2-row' },
                h(
                  'span',
                  { className: `ocg2-chip ${cred.present ? 'ok' : 'off'}` },
                  cred.present
                    ? (cred.source === 'dsh-credentials' ? t('credStored') : t('credEnv'))
                    : t('credMissing')
                ),
                h(
                  'a',
                  {
                    href: status?.consoleUrl || 'https://opencode.ai/console',
                    target: '_blank',
                    rel: 'noreferrer',
                    className: 'ocg2-btn'
                  },
                  t('credConsole')
                )
              )
            ),
            h(
              'div',
              { className: 'ocg2-row' },
              h('span', { className: 'ocg2-meta' }, `${t('credRefLabel')}: ${cred.ref || 'OPENCODE_GO_API_KEY'}`),
              cred.fingerprint
                ? h('span', { className: 'ocg2-meta' }, `${t('credFingerprint')}: ${cred.fingerprint}`)
                : null
            ),
            h(
              'div',
              { className: 'ocg2-row' },
              h('input', {
                type: 'password',
                className: 'ocg2-input',
                style: { flex: '1 1 260px' },
                autoComplete: 'off',
                spellCheck: false,
                value: keyInput,
                disabled: busy !== '' || !cred.canSave,
                placeholder: cred.present ? t('credPlaceholderReplace') : t('credPlaceholder'),
                onChange: (e) => setKeyInput(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === 'Enter' && keyInput.trim() && cred.canSave && busy === '') {
                    e.preventDefault();
                    void callAction('saveKey', 'go/credential', {
                      body: { apiKey: keyInput.trim() },
                      successMsg: t('credSaved')
                    }).then((ok) => {
                      if (ok) setKeyInput('');
                    });
                  }
                }
              }),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ocg2-btn primary',
                  disabled: busy !== '' || !cred.canSave || !keyInput.trim(),
                  onClick: async () => {
                    const ok = await callAction('saveKey', 'go/credential', {
                      body: { apiKey: keyInput.trim() },
                      successMsg: t('credSaved')
                    });
                    if (ok) setKeyInput('');
                  }
                },
                busy === 'saveKey' ? t('saving') : t('credSave')
              ),
              hasDshCred
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ocg2-btn danger',
                      disabled: busy !== '' || !cred.canClear,
                      onClick: async () => {
                        if (!confirmClearKey) {
                          setConfirmClearKey(true);
                          showToast(t('credClearConfirm'), 'bad');
                          return;
                        }
                        setConfirmClearKey(false);
                        await callAction('clearKey', 'go/credential/clear', {
                          successMsg: t('credCleared')
                        });
                      }
                    },
                    t('credClear')
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'ocg2-btn',
                  disabled: busy !== '',
                  onClick: () => callAction('clearCache', 'go/clear', { successMsg: t('cacheCleared') })
                },
                t('clearCache')
              )
            ),
            !cred.canSave ? h('div', { className: 'ocg2-note' }, t('credReadonly')) : null,
            h('div', { className: 'ocg2-note' }, t('credNote'))
          ),
          h(
            'div',
            { key: 's-poll', className: 'ocg2-card' },
            h('h3', { className: 'ocg2-card-title' }, t('settingsPollingTitle')),
            h(
              'div',
              { className: 'ocg2-row' },
              h('span', { style: { fontWeight: 500 } }, t('autoRefreshLabel')),
              h(
                'select',
                {
                  className: 'ocg2-select',
                  value: String(go.settings?.autoRefreshMinutes ?? 15),
                  disabled: busy !== '',
                  onChange: (e) => callAction('setPoll', 'go/settings', {
                    body: { autoRefreshMinutes: Number(e.target.value) }
                  })
                },
                refreshOptions.map((m) =>
                  h('option', { key: m, value: String(m) }, m === 0 ? t('autoRefreshOff') : t('autoRefreshEvery', { m }))
                )
              )
            ),
            h('div', { className: 'ocg2-note' }, t('settingsRefreshDesc')),
            h('div', { className: 'ocg2-meta' },
              `${t('settingsTimeouts')}: firstEvent ${Math.round((status?.timeouts?.firstEventTimeoutMs || 180000) / 1000)}s · idle ${Math.round((status?.timeouts?.streamIdleTimeoutMs || 120000) / 1000)}s`
            ),
            h('div', { className: 'ocg2-note' }, `${t('settingsRetry')}: ${t('settingsRetryDetail')}`)
          ),
          h(
            'div',
            { key: 's-subagent', className: 'ocg2-card' },
            h(
              'div',
              { className: 'ocg2-card-head' },
              h('h3', { className: 'ocg2-card-title' }, t('subagentTitle')),
              h(
                'div',
                { className: 'ocg2-row' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ocg2-btn',
                    disabled: busy !== '',
                    onClick: () => callAction('resetTiers', 'go/tiers', {
                      body: { reset: true },
                      successMsg: t('subagentTiersReset')
                    })
                  },
                  t('subagentResetTiers')
                ),
                h(
                  'button',
                  { type: 'button', className: 'ocg2-btn primary', onClick: copyYaml },
                  yamlCopied ? t('copied') : t('copy')
                )
              )
            ),
            h('div', { className: 'ocg2-note' }, t('subagentDesc')),
            h('pre', { className: 'ocg2-pre' }, subagentYaml)
          ),
          h(
            'div',
            { key: 's-diag', className: 'ocg2-card' },
            h('h3', { className: 'ocg2-card-title' }, t('diagTitle')),
            h('div', { className: 'ocg2-meta' }, `${t('lastBillingLabel')}: ${go.lastBilling?.billingSource || '–'} · ${t('allowanceLabel')}: ${go.lastBilling?.allowance ?? '–'}`),
            go.paths
              ? h('pre', { className: 'ocg2-pre' },
                  Object.entries(go.paths)
                    .filter(([, v]) => Boolean(v))
                    .map(([k, v]) => `${k}: ${v}`)
                    .join('\n')
                )
              : null
          )
        ];
      };

      const renderCtxModal = () => {
        if (!ctxModal) return null;
        const saveCtx = async () => {
          const val = Number(ctxInput);
          const ok = await callAction('ctxSave', 'go/context', {
            body: { modelId: ctxModal.id, contextWindow: val },
            successMsg: t('ctxSaved')
          });
          if (ok) setCtxModal(null);
        };
        const resetCtx = async () => {
          const ok = await callAction('ctxReset', 'go/context', {
            body: { modelId: ctxModal.id, reset: true },
            successMsg: t('ctxReset')
          });
          if (ok) setCtxModal(null);
        };

        return h(
          'div',
          {
            className: 'ocg2-backdrop',
            onClick: (e) => {
              if (e.target === e.currentTarget && busy === '') setCtxModal(null);
            }
          },
          h(
            'div',
            { className: 'ocg2-modal', role: 'dialog', 'aria-modal': true, 'aria-label': t('ctxModalTitle') },
            h('h3', { className: 'ocg2-card-title' }, t('ctxModalTitle')),
            h('div', { className: 'ocg2-meta' }, `${ctxModal.id} · ${t('ctxCatalogVal')}: ${formatCtx(ctxModal.catalogContextWindow)}`),
            h('label', { className: 'ocg2-meta', htmlFor: 'ocg2-ctx-input' }, t('ctxInputLabel')),
            h('input', {
              id: 'ocg2-ctx-input',
              type: 'number',
              min: 1024,
              max: 100000000,
              className: 'ocg2-input',
              value: ctxInput,
              onChange: (e) => setCtxInput(e.target.value),
              onKeyDown: (e) => {
                if (e.key === 'Escape') setCtxModal(null);
                if (e.key === 'Enter' && busy === '') void saveCtx();
              }
            }),
            h('div', { className: 'ocg2-note' }, t('ctxRangeNote')),
            h(
              'div',
              { className: 'ocg2-row' },
              h('button', { type: 'button', className: 'ocg2-btn ghost', disabled: busy !== '', onClick: resetCtx }, t('ctxRestoreDefault')),
              h('span', { className: 'ocg2-spacer' }),
              h('button', { type: 'button', className: 'ocg2-btn', disabled: busy !== '', onClick: () => setCtxModal(null) }, t('cancel')),
              h('button', { type: 'button', className: 'ocg2-btn primary', disabled: busy !== '', onClick: saveCtx }, t('save'))
            )
          )
        );
      };

      const themeAttr = theme === 'dark' || theme === 'light' ? theme : undefined;

      return h(
        'div',
        { className: 'ocg2-page', 'data-ocg2-theme': themeAttr, 'data-ocg2-channel': _OCN_CHANNEL.channel },
        h(
          'div',
          { className: 'ocg2-header' },
          h(
            'div',
            { className: 'ocg2-title-wrap' },
            h(
              'div',
              { className: 'ocg2-title-row' },
              h('h2', { className: 'ocg2-title' }, t('title')),
              h('span', { className: 'ocg2-chip info' }, `v${status?.version || '2.0.0'}`),
              IS_DEV ? h('span', { className: 'ocg2-chip warn' }, 'DEV') : null
            ),
            h('p', { className: 'ocg2-subtitle' }, t('subtitle'))
          ),
          h(
            'div',
            { className: 'ocg2-toolbar-right' },
            h(
              'button',
              {
                type: 'button',
                className: 'ocg2-btn',
                title: theme === 'dark' ? t('themeLight') : t('themeDark'),
                'aria-label': theme === 'dark' ? t('themeLight') : t('themeDark'),
                onClick: toggleTheme
              },
              theme === 'dark' ? '☀' : '☾'
            ),
            h(
              'div',
              { className: 'ocg2-seg-group' },
              [['zh-Hant', '繁'], ['zh', '簡'], ['en', 'EN']].map(([code, lbl]) =>
                h('button', {
                  key: code, type: 'button',
                  className: `ocg2-seg${lang === code ? ' is-active' : ''}`,
                  onClick: () => switchLang(code)
                }, lbl)
              )
            )
          )
        ),
        IS_DEV ? h('div', { className: 'ocg2-dev-banner' }, t('devBanner')) : null,
        h(
          'div',
          { className: 'ocg2-tabs', role: 'tablist' },
          [
            ['overview', t('tabOverview')],
            ['usage', t('tabUsage')],
            ['models', t('tabModels')],
            ['events', t('tabEvents')],
            ['settings', t('tabSettings')]
          ].map(([id, label]) =>
            h('button', {
              key: id,
              type: 'button',
              role: 'tab',
              'aria-selected': tab === id,
              className: `ocg2-tab${tab === id ? ' is-active' : ''}`,
              onClick: () => setTab(id)
            }, label)
          )
        ),
        loading
          ? h('div', { className: 'ocg2-card' }, h('div', { className: 'ocg2-note' }, t('loading')))
          : (loadErr && !status
              ? h('div', { className: 'ocg2-card' },
                  h('div', { className: 'ocg2-alert' }, loadErr),
                  h('button', { type: 'button', className: 'ocg2-btn', onClick: () => fetchStatus(range) }, t('retry'))
                )
              : (tab === 'overview'
                  ? renderOverview()
                  : (tab === 'usage'
                      ? renderUsage()
                      : (tab === 'models'
                          ? renderModels()
                          : (tab === 'events' ? renderEvents() : renderSettings()))))),
        h(
          'div',
          { className: 'ocg2-footer' },
          h('span', null, `opencode-next v${status?.version || '2.0.0'}${IS_DEV ? ' (dev side-by-side)' : ''}`),
          h(
            'div',
            { className: 'ocg2-row' },
            h('a', { href: 'https://github.com/kizaki-R/OpenCode-Next-for-DSH', target: '_blank', rel: 'noreferrer' }, 'GitHub'),
            h('a', { href: 'https://github.com/kizaki-R/OpenCode-Next-for-DSH/issues', target: '_blank', rel: 'noreferrer' }, 'Issues'),
            h('a', { href: 'https://www.npmjs.com/package/opencode-next', target: '_blank', rel: 'noreferrer' }, 'npm')
          )
        ),
        renderCtxModal(),
        toast ? h('div', { className: `ocg2-toast ${toast.tone}` }, toast.text) : null
      );
    }

    // 保留 OpenCode-Next 原版銀藍鏈環 LOGO；<defs> ID 加獨立前綴避免與同頁 v1.1.2 衝突。
    const NAV_ICON_SVG =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="76 76 360 360" width="16" height="16" fill="none" data-ocn-v2-nav="1" style="flex:none;vertical-align:middle;">' +
      '<defs>' +
      '<linearGradient id="ocn2-nav-gRing" gradientUnits="userSpaceOnUse" x1="0" y1="158" x2="0" y2="354">' +
      '<stop offset="0" stop-color="#A8B5C8"/>' +
      '<stop offset="1" stop-color="#5B6B82"/>' +
      '</linearGradient>' +
      '<linearGradient id="ocn2-nav-gChev" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#06B6D4"/>' +
      '<stop offset="1" stop-color="#2563EB"/>' +
      '</linearGradient>' +
      '<mask id="ocn2-nav-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">' +
      '<rect width="512" height="512" fill="#fff"/>' +
      '<path d="M377.15 200.85 A78 78 0 1 0 377.15 311.15" fill="none" stroke="#000" stroke-width="64" stroke-linecap="round"/>' +
      '</mask>' +
      '</defs>' +
      '<g transform="translate(256 256) scale(1.12) translate(-256 -256)">' +
      '<g transform="translate(11 0)">' +
      '<circle cx="190" cy="256" r="78" fill="none" stroke="url(#ocn2-nav-gRing)" stroke-width="40" mask="url(#ocn2-nav-cut)"/>' +
      '<path d="M377.15 200.85 A78 78 0 1 0 377.15 311.15" fill="none" stroke="url(#ocn2-nav-gRing)" stroke-width="40" stroke-linecap="round"/>' +
      '<path d="M334 234 L356 256 L334 278" fill="none" stroke="url(#ocn2-nav-gChev)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</g>' +
      '</g>' +
      '</svg>';

    function patchNavIcon() {
      if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
      if (!document.querySelector('[role="dialog"]')) return;
      for (const span of document.querySelectorAll('span')) {
        if (span.textContent && span.textContent.trim() === NAV_LABEL) {
          const btn = span.closest('button');
          if (btn) {
            const svg = btn.querySelector('svg');
            if (svg && svg.dataset.ocnV2Nav !== '1') {
              svg.outerHTML = NAV_ICON_SVG;
            }
          }
        }
      }
    }

    return {
      name: NS,
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [label, fn] of [
          [`${NS}: style`, ensureStyles],
          [`${NS}: zh-Hant`, () => ctx.locale?.addLanguage?.({ id: 'zh-Hant', label: '繁體中文', fallback: 'zh' })],
          [`${NS}: dictionaries`, () => ctx.locale?.register?.(NS, COPY)]
        ]) {
          try {
            fn();
          } catch (error) {
            console.warn(`${label} skipped —`, error);
          }
        }

        if (typeof window !== 'undefined' && typeof window.setInterval === 'function') {
          const timer = window.setInterval(patchNavIcon, 500);
          const onClick = () => queueMicrotask(patchNavIcon);
          if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            document.addEventListener('click', onClick, true);
          }
          if (typeof ctx.effect === 'function') {
            ctx.effect(() => () => {
              window.clearInterval?.(timer);
              if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
                document.removeEventListener('click', onClick, true);
              }
            }, `${NS}: nav icon timer`);
          }
        }

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: NS,
              order: NAV_ORDER,
              label: () => NAV_LABEL,
              locale: NS
            },
            (props) => h(SettingsPage, { ctx, ...props })
          )
        );
      }
    };
  }
});
