# OpenCode-Next (`opencode-next`) v2.0.0

[English](./README.md) | 繁體中文

專為 **DeepSeek Harness (DSH)** 打造的 **OpenCode Go** 訂閱制模型提供者與用量儀表板。

> **v2.0.0 重大變更（Breaking Changes）**
> - 因應上游 OpenCode `2.5+`／`2.6+` 免費通道客戶端限制，**已完全移除免費 OAuth 通道**（Bun transport、裝置碼登入、匿名通道、模型探測與相關 CLI）。
> - OpenCode Go 的 DSH Provider ID 由 `opencode-go-subscription` 統一為 **`opencode-next`**（有需要仍可在外掛設定以 `providerId` 覆寫）。
> - 舊版 v1 免費通道狀態檔（`opencode-next.{accounts,models,picker,token}.json`）會直接忽略，**不會自動刪除**。

## 核心特色

- **純 OpenCode Go 官方端點**：僅連線官方 `https://opencode.ai/inference/go/*`（強制 `redirect: 'manual'`、固定網域、使用真實 DSH `sessionId`、不含任何偽裝標頭）。
- **配額儀表、趨勢與消耗推估**：追蹤 `5 小時滾動`、`7 天週額度`、`1 月度額度`，保存本機時間序列快照、繪製 SVG 趨勢折線圖，並計算每小時消耗速率（`%/h`）、重置前預估使用率與預計觸頂時間。
- **各模型用量帳本**：針對經由本外掛發起的每一次 Go 推論記錄脫敏統計（未快取輸入、快取讀取、快取寫入、輸出、推理、快取命中率、平均耗時、成功率與上游回傳的 `cost`）。**絕不儲存對話內容、回覆文字或金鑰**。
  - *資料邊界說明*：僅統計透過本外掛發起的呼叫；你在官方 OpenCode 客戶端或其他地方使用的額度只會反映在上方配額百分比中。
- **新一代五分頁儀表板**：**總覽／用量明細／模型／請求紀錄／設定與診斷**，內建圖表互動懸浮卡片（每日長條圖支援「按 Token／按模型」切換）、模型頁「更新模型清單」按鈕、獨立可篩選的近期請求紀錄，`繁`／`簡`／`EN` 語系切換與動態日間／深色主題切換。
- **模型管理與上下文覆寫**：支援搜尋、資格與能力篩選（工具／推理／圖片）、批次全選／取消、以及單一 Go 模型覆寫 Context Window（`1,024`–`100,000,000`）。
- **子代理模型分層輔助**：可將 Go 模型標記為 `輕量 / 快速`、`標準主力`、`重度推理`，並一鍵複製可直接貼入 `~/.dsh/settings.yaml` 的 `subagent-model-selection-settings` 白名單設定片段。
- **安全有限重試與看門狗**：未輸出任何內容前的暫時性錯誤（`5xx`、逾時、連線瞬斷、短限流 `<= 60s`）最多重試 3 次（`3s / 6s / 10s`）；額度用盡、驗證失敗、重導向與吐字後中斷絕不重試。
- **支援雙開開發模式**：開發測試期間可執行 `npm run channel:dev` 以 `opencode-next-v2-dev`（`private: true`、獨立路由／樣式／分頁／快取檔）與正式版 `v1.1.2` 並存對比；發布前再執行 `npm run channel:prod` 切回正式識別。

## 從 v1.x 升級

1. 更新或重新安裝 `opencode-next`（`v2.0.0`）。
2. 在 DSH 模型選單改選統一後的 Provider **`opencode-next`**（原為 `opencode-go-subscription`）。
3. 既有的 `OPENCODE_GO_API_KEY` 憑證與 `opencode-next.go-picker.json`／`opencode-go.cache.json` 可直接沿用。
4. 若仍需使用 OpenCode 免費模型，請直接使用官方 OpenCode 客戶端。

## 驗證與開發指令

```bash
npm run check     # 全模組語法檢查
npm test          # 完整測試套件 + 真實資料檔零異動守門 + 打包完整性檢查
npm run smoke     # 唯讀載入與憑證檢查
```

```bash
npm run channel:dev   # 切換為 opencode-next-v2-dev（雙開測試，防誤發 npm）
npm run channel:prod  # 發布前切換回 opencode-next@2.0.0
```

## 授權

MIT License — 詳見 [LICENSE](./LICENSE) 與 [CHANGELOG.md](./CHANGELOG.md)。
