# render.js — 題目卡與行內圖

## 流程

1. 中文題幹用 `plainText || questionTextChi`，並傳入 `diagramSrcs(q)`。
2. `[圖：…]` 依出現次序對上 `inlineDiagrams` 的路徑（逗號分隔，`diagrams/…`，拒絕 `..` 與 URL scheme）。
3. 每個標記畫成 `<figure class="inline-diagram-figure">`：圖最多約 680px 寬，短 alt（≤48 字且不是單獨「圖」）才加 `<figcaption>`。
4. 點圖在 `#question-grid` 上開一次 `<dialog>`，用 `img.currentSrc` 放大；再點關閉。監聽只綁一次（`dataset.diagramZoom`）。
5. 英文題幹傳 `images = null`，不重複顯示圖。

沒有標記但有圖時，全部圖接在第一行含「圖」的句子後面。多出來的標記維持原文；多出來的圖接在末尾。

## 架構取捨

| 選項 | 選擇 | 原因 |
| --- | --- | --- |
| 圖放哪 | 只在中文題幹 | 英文區塊不傳圖，避免同一張圖出現兩次 |
| 說明文字 | 短 alt 才做 caption | 長標記（例如整段百分比）留在 `alt`，畫面不會被一行字撐開 |
| 放大 | 原生 `dialog` | 不另加 lightbox 依賴；點背景即關 |

## 修改史

- 2026-12：行內圖由裸 `<img>` 改為 figure + 點擊放大，配合 HKEAA Paper 2 題幹補圖。

## 待辦

無。

## 文字版 E2E

打開一題有 `[圖：]` 的題目：圖在引用該圖的句子附近、有細邊框、不超出卡片寬度。點圖出現近全螢幕預覽，再點一下關閉。英文題幹沒有同一張圖。
