# render.js — 題目卡、行內圖、Markdown

## 流程

1. 中文題幹用 `plainText || questionTextChi`，並傳入 `diagramSrcs(q)`。
2. `[圖：…]` 依出現次序對上 `inlineDiagrams` 的路徑（逗號分隔，`diagrams/…`，拒絕 `..` 與 URL scheme）。
3. 每個標記畫成 `<figure class="inline-diagram-figure">`：圖最多約 680px 寬。標記內的說明**不**畫在圖下（試卷本身已有圖）。說明放在 `.inline-diagram-fallback`，只在圖載入失敗（`figure.is-missing`）時顯示。
4. 點圖在 `#question-grid` 上開一次 `<dialog>`，用 `img.currentSrc` 放大；再點關閉。監聽只綁一次（`dataset.diagramZoom`）。
5. 英文題幹在含有 `[圖：]` 時，把 `inlineDiagrams` 每個路徑的副檔名改成 `-en` 再傳入（`diagrams/foo.png` → `diagrams/foo-en.png`）。沒有標記就不傳圖。
6. 題幹、答案、評卷報告的正文經 `renderBankMarkdown()`（`PoeMarkdown.renderToHtml`）。管道表格、清單、`**粗體**` 會畫出來。題庫裡原有的 `<sup>`、`<sub>`、`<u>` 保留，其餘標籤轉義。複製按鈕仍複製原文。
7. 中英同一欄包在 `.q-pair`（`q-pair-stem`／`answer`／`report`）。語言和檢視由 `body` class 控制，見 [`user-settings.kb.md`](user-settings.kb.md)。
8. 分類標籤開啟（`showQuestionTags`）時，若 `RequiredKnowledge.displayGroups(q)` 有內容，分類區加上「所需知識」標籤。分題 scope 的標題是「所需知識（分題 …）」。標籤顯示詞表 label，點下去以該 label 篩選 `requiredKnowledge`。細節見 [`required-knowledge.kb.md`](required-knowledge.kb.md)。

沒有標記但有圖時，全部圖接在第一行含「圖」的句子後面。多出來的標記維持原文；多出來的圖接在末尾。

有行內圖，或正文含已渲染的 `<table>`，或用戶設定「預設展開」時，該區塊載入後是展開的。

## 架構取捨

| 選項 | 選擇 | 原因 |
| --- | --- | --- |
| 圖放哪 | 中文用原檔，英文用 `-en` | 雙語時各欄看到該語文試卷的圖；英文題幹沒有 `[圖：]` 時不插圖 |
| 說明文字 | 圖載入成功就不顯示 | 畫面跟試卷一樣只見圖；說明留作圖片未能載入時的後備 |
| 放大 | 原生 `dialog` | 不另加 lightbox 依賴；點背景即關 |
| 表格 | 卡片內 `width: max-content; max-width: 100%`，儲存格換行 | 短表不要拉滿整張卡；長表不可超出卡片 |
| 語言／檢視 | CSS 藏區塊，不重繪列表 | 切換時保留目前頁和已展開的區塊 |
| MC 的分題列 | 不顯示 | MC 沒有分題，卡片上不必寫「沒有分題」 |

## 修改史

- 2026-12：行內圖由裸 `<img>` 改為 figure + 點擊放大，配合 HKEAA Paper 2 題幹補圖。
- 2026-12：圖說不再常駐圖下。載入成功只見圖；載入失敗才顯示標記裡的說明。
- 2026-12：題目卡正文渲染 Markdown 表格；中英區塊成對，配合列表上的語言、檢視和並排。
- 2026-12：英文題幹的 `[圖：]` 對上 `inlineDiagrams` 的 `-en` 圖檔。
- 2026-12：MC 題目卡不顯示「分題」列。
- 2026-12-22：題目卡分類區顯示所需知識標籤（PR #124）。

## 待辦

無。

## 文字版 E2E

打開一題有 `[圖：]` 的題目：圖在引用該圖的句子附近、有細邊框、不超出卡片寬度，圖下沒有再寫一遍圖的內容。點圖出現近全螢幕預覽，再點一下關閉。把圖的網址改成不存在的路徑後，同一位置改為顯示「圖片未能載入」和標記裡的說明。英文題幹若有 `[圖：]`，同一位置顯示檔名帶 `-en` 的圖；沒有標記則英文欄不插圖。

打開有管道表格的答案（例如 DSE-2017-P2-07）：表格是網格，長的儲存格會換行，不把整張卡撐出畫面。`<sub>` 顯示成下標，`<u>` 顯示成底線。

語言選「中文」後英文區塊消失；選「英文」後中文消失；選「雙語」後兩者都在。「題目」只見題目；「答案」見題目和答案、不見評卷報告；「完整」三者都在；「評卷報告」只見答案和評卷報告。雙語時「並排」左右各一欄，窄螢幕改回上下。
