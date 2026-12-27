# my-poslaju-size 專案開發規範

- 地區分類：**`(A)` 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2：`data-region="MY"`（Malaysia）。
- 支援語系：Beta 期雙語 **`[ms, en]`**（首選不支援時依 `languages.md` 強制回退 `en`）；`#language` 依 **R127** 收折進「？」彈窗頂端。
- 核心架構：
  - `calc.js`：純計算邏輯（無 DOM 依賴），導出 `LAW_META`（`region: 'MY'`, `taxYear: '2025-2026'`, `reviewDue: '2027-03-31'`）、`isReviewDueExpired`（`Date.UTC`）、體積重 `L×W×H÷5000`、Peninsular / Sabah / Sarawak 五區費率表、整數 `sen`（1 RM = 100 sen）計算與 6% 物流 SST 拆分、Pos Laju 尺寸／重量上限檢查與 Prepaid 包裝適配判斷。
  - `app.js`：DOM 狀態管理、即時試算、預設範本／一鍵重設 Undo Toast（`popover="manual"`）、A4 列印與複製摘要。
  - `locales.js`：`ms` / `en` 雙語字典與語系偵測。
- 寫入、測試與預覽指令：
  - `node tools/icons.mjs`
  - `node tools/prepare-preview.mjs`
  - `node --test tools/verify.mjs`
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs . --strict`
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs .`
