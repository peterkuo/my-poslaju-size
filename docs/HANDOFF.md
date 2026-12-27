# my-poslaju-size 接手紀錄

## 基本資訊與發布狀態

- **版本標記**：`v001 · Beta`（`version.js`：`RELEASE = 'v001'`）
- **地區與分類**：**`(A)` 類硬法規地區限定 App**，`data-region="MY"`（Malaysia）
- **語系**：Beta 期雙語 `[ms, en]`（不支援之首選語系依 `languages.md` 強制回退 `en`）；`#language` 收折於「？」頂端（R127）。
- **目前狀態**：**本機完成並通過全套硬防線與獨立唯讀「評審團 2.1」實機複驗，已完成本機 `git commit`，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**。

## 驗收成績與實測紀錄

- **獨立唯讀評審團 2.1**：**93 / 100**（第二輪複驗 PASS，零 P0 / 零 P1；複驗後另順手落地 3 項 P2 微調：桌機限高＋頂距微縮、超重 30 kg 封頂標註、複製摘要在地化＋燃油列＋分頁 `aria-label`）。
- **硬防線**：
  - `node --test tools/verify.mjs`：21/21 全綠
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs my-poslaju-size --strict`：0 error(s), 0 warn(s)
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs my-poslaju-size`：8/8 gates 全綠
- **合規底線**：R105/R161（`@media screen` & `@media print` `[hidden]`）、R110/R185（`#moreApps` 僅置「？」底部）、R127（手機頂列 44px 單行＋`#language` 入「？」頂端）、R053（`#share` 入「？」頂端）、R130/R196（`LAW_META`、`Date.UTC()` `reviewDue` 跨年度黃條、結果區與「？」雙錨點免責三要素）、R170（`minmax(0,1fr)`＋`size="1"`）。

## 公開清單 18 語系一句話簡介草稿（R040）

- `en`: Calculate Malaysia Pos Laju volumetric weight (L×W×H÷5000), size limits, and Zone 1–5 rates across Peninsular, Sabah, and Sarawak offline.
- `zh-TW`: 馬來西亞 Pos Laju 包裹材積重（L×W×H÷5000）、尺寸上限與西馬／沙巴／砂拉越五區運費（含 6% SST）離線試算。
- `zh-CN`: 马来西亚 Pos Laju 包裹体积重（L×W×H÷5000）、尺寸上限与西马／沙巴／砂拉越五区运费（含 6% SST）离线计算。
- `ja`: マレーシア Pos Laju の容積重量（L×W×H÷5000）・サイズ上限・半島／サバ／サラワク5区分料金をオフライン試算。
- `ko`: 말레이시아 Pos Laju 부피무게(L×W×H÷5000), 크기 제한 및 반도·사바·사라왁 5개 구역 요금을 오프라인 계산합니다.
- `es`: Calcula en línea cero el peso volumétrico Pos Laju de Malasia (L×A×H÷5000), límites y tarifas por zonas 1–5.
- `pt`: Calcule offline o peso volumétrico Pos Laju da Malásia (C×L×A÷5000), limites e tarifas das zonas 1–5.
- `fr`: Calculez hors ligne le poids volumétrique Pos Laju (Malaisie, L×l×H÷5000), les limites et tarifs zones 1–5.
- `de`: Berechnet offline das Pos-Laju-Volumengewicht (Malaysia, L×B×H÷5000), Maßlimits und Zonentarife 1–5.
- `it`: Calcola offline peso volumetrico Pos Laju (Malesia, L×P×A÷5000), limiti e tariffe zone 1–5.
- `ru`: Офлайн-расчёт объёмного веса Pos Laju (Малайзия, Д×Ш×В÷5000), лимитов и тарифов по зонам 1–5.
- `tr`: Malezya Pos Laju hacimsel ağırlık (U×G×Y÷5000), boyut sınırları ve 1–5 bölge ücretlerini çevrimdışı hesaplayın.
- `ar`: احسب دون إنترنت الوزن الحجمي لـ Pos Laju ماليزيا (الطول×العرض×الارتفاع÷5000) والحدود وتعرفة المناطق 1–5.
- `hi`: मलेशिया Pos Laju का वॉल्यूमेट्रिक वज़न (L×W×H÷5000), आकार सीमा और ज़ोन 1–5 शुल्क ऑफ़लाइन गणना करें।
- `bn`: মালয়েশিয়া Pos Laju-এর ভলিউমেট্রিক ওজন (L×W×H÷5000), মাপের সীমা ও জোন ১–৫ ভাড়া অফলাইনে হিসাব করুন।
- `id`: Hitung berat volumetrik Pos Laju Malaysia (P×L×T÷5000), batas ukuran, dan tarif Zona 1–5 secara luring.
- `vi`: Tính ngoại tuyến trọng lượng quy đổi Pos Laju Malaysia (D×R×C÷5000), giới hạn kích thước và cước vùng 1–5.
- `th`: คำนวณน้ำหนักปริมาตร Pos Laju มาเลเซีย (กว้าง×ยาว×สูง÷5000) ขีดจำกัดขนาด และค่าส่งโซน 1–5 แบบออฟไลน์

## 待辦與後續

- 由 GH 發布員統一執行 `gh repo create`、推送 `main`、啟用 GitHub Pages，並投遞 `directory-queue`。
- 未來摘除 `Beta` 轉正式版前，依 `languages.md` 補齊 18 語 UI 與 `PERSONA-QA.md` 黑盒驗收；並於 `2027-03-31`（`LAW_META.reviewDue`）前複核 Pos Malaysia 最新費率與東馬燃油附加費公告。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T13:05:53.035Z
- **GitHub 儲存庫**：https://github.com/peterkuo/my-poslaju-size（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/my-poslaju-size/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs my-poslaju-size --sync --queue` 投遞至 `webApps` 待合批收錄。
