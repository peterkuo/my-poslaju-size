# my-poslaju-size 專案知識庫

## 🎯 願景、憲法與真人原話

- 定位為馬來西亞 `(A)` 類硬法規／硬格式地區限定 App（`data-region="MY"`），專注解決西馬（Peninsular）、沙巴（Sabah）與砂拉越（Sarawak）間寄送 Pos Laju 包裹時「實重 vs 材積重（`L×W×H÷5000`）計費陷阱」與五區費率試算。
- 最高原則（2026-12-27）：「真人比評審團更貴。減少真人的介入」——所有開發與驗收在 AI 內部完成「硬防線全綠 ⇄ 評審團 2.1 ≥ 90 分」閉環，零 P0/P1 方可提交。
- Beta 期採 `[ms, en]` 雙語，嚴守 `R127`（`#language` 收進「？」頂端、手機頂列單行）、`R110`（`#moreApps` 僅置「？」底部）、`R053`（個人試算工具分享鍵置「？」頂端）、`R130`（`LAW_META`、跨年度黃條、雙錨點免責三要素）。

## 💡 給人看的技術真相與決策依據

- **整數 `sen` 運算與 6% 物流 SST 守恆**：Pos Malaysia 國內快遞適用 RMCD Group J 的 **6% 服務稅（SST）**（非一般服務業的 8%）。所有金額以整數 `sen`（`1 RM = 100 sen`）計算，由含稅參考價反推 `baseExSstSen = Math.round(refSen / 1.06)`，確保啟用燃油附加費時仍滿足 `baseExSstSen + fuelSen === subtotalExSstSen` 與 `subtotalExSstSen + sstSen === totalSen`，完全無浮點尾差。
- **2026 東馬空運燃油附加費設計取捨**：Pos Malaysia 自 2026 年 3 月起針對 Zone 4／5（跨東馬空運航段）每週五滾動調整燃油附加費；為兼顧開箱「標準櫃台參考價」純淨度與實務彈性，將燃油附加費（預設 `0%`，提供 `0% / 10% / 15%` 快捷鍵）收折於 `<details id="fuelDetails">` 獨立開關，且計算引擎對非 Zone 4／5 航段自動歸零。
- **Pos Laju Prepaid 聰明適配**：Pos Laju Prepaid 信封／紙箱採一口價且**不計材積重**，因此在計算器內透過排序後邊長比較（方向無關）即時提示是否可改裝進 Prepaid S/L，幫賣家一眼避開材積重溢價。
- **單檔離線禁令注意**：`tools/verify.mjs` 禁止 `offline.html` 出現 `location.reload`，因此 `#fatalRecoverBtn` 直接清除 `localStorage` 並就地重設記憶體狀態與重繪畫面，在 `https://` 與 `file://` 單檔離線環境皆可一鍵自癒。

## ⭐ 核心決策與踩坑解法

- **桌機與手機首屏收斂**：`390×844` 手機版透過隱藏輸入卡重複的 `#zonePill`、改 4 欄等寬快速膠囊 Grid 與單行標題字級調整，達成頂列 `44px` 與首屏 `shRatio = 1.00`；`@media print` 補寫 `[hidden] { display: none !important; }` 防止被 `.review-banner`／`.check-row`／`.bd-row` 的 flex 規則覆蓋印出隱藏欄位。
- **超重 30 kg 封頂提醒**：Pos Laju 標準國內櫃台上限為 30 kg，`tariffSenFor` 超過 30 kg 時以 30 kg 費率封頂並在明細與比價表標題加註「capped at 30 kg / had 30 kg」搭配紅色警示膠囊。

## 📥 近期收件區

- （暫無未整理事項）
