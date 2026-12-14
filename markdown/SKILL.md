# 從 DSE PDF 整理中文題目 Markdown

把 `econ-database-data` 的掃描試卷整理成 `markdown/DSE-YYYY-P2-Chi.md`。人和程式都讀同一份檔：題文是 Markdown，圖是旁邊的 PNG，圖上印出的標籤再寫進 `figure` 區塊。

## 來源

- 試卷在私有 repo `mas-repo/econ-database-data`，路徑 `shared/past-papers/DSE YYYY (Chi).pdf`。
- 2026 中文卷是掃描檔：每頁一張 JPEG，沒有文字層。`pdftotext` 是空的。
- 題庫 `questionTextChi` 可以對照，但和 PDF 不一致時以 PDF 為準。2026 卷二的題庫缺了第 8 題成衣產量，第 10 題也在資料 A 之後截斷。

## 範圍

- 只收題目。不收答題橫線、電腦條碼、頁邊「寫於邊界以外的答案」、評卷參考、考生表現。
- 2026 中文卷：卷二題目大約在第 25–50 頁；評卷參考大約從第 52 頁起。
- 檔名：`DSE-YYYY-P2-Chi.md`。題目 id：`DSE-YYYY-P2-01`。二級標題就是 id，方便按 `## DSE-...` 切開。

## 文字

- 用 Traditional Chinese OCR（`tesseract -l chi_tra+eng`）對出句子，再看頁面圖確認。OCR 會把「，」收成「,」，也會漏掉粗體。
- 試卷用粗體標出限制詞（例如**兩個**、**一項**、**兩項**、**毋須運用圖表**）。Markdown 用 `**`。底線用 `<u>`。
- 千位空格保留試卷寫法：`1 200`、`2 000`，不要改成逗號。
- 數字表寫成 GFM 表，不要裁成圖。

## 圖像

曲線圖、折線圖不能還原成表。裁圖，不要用散文代替圖，也不要把折線估成座標。

1. 用 PyMuPDF 以頁面寬高的比例 `clip` 裁圖，約 180 dpi，存成 PNG。
2. 打開裁圖檢查：軸名、刻度、曲線名稱、原點都要完整；題幹句子、分題、答題線不要留在圖裡。差一點就改比例再裁。
3. 檔名：`markdown/images/DSE-YYYY-P2-06-fig1.png`、`...-10-srcB.png`。Markdown 用相對路徑。
4. 圖後加一個 `figure` 圍欄，只列圖上印出來的標籤（軸名、刻度、系列名稱、交點）。折線的高低以 PNG 為準，圍欄裡寫明不另估座標。
5. 在檔首 YAML 的 `images` 列出同一批檔。

2026 卷二需要裁圖的只有三處：第 6 題圖 1、第 9 題圖 2、第 10 題資料 B。第 1、2、5、8 題是表。

## 不要做的事

- 不要把評卷參考或答案寫進題目檔。答案和考生表現另寫 `DSE-YYYY-P2-Chi-Marking.md`。
- 不要用英文題幹補中文句子。數字若在中文表裡印出，就照中文表抄。
- 這些檔放在 `markdown/`。Pages 部署只組裝 runtime 靜態檔，不會把這個資料夾送上站。

## 寫入 HKEAA 題庫

`markdown/DSE-YYYY-P2-Chi.md` 是試卷。私有 repo `econ-database-data` 的 `shared/data/database-hkeaa.json` 裡，卷二中文題幹跟這份檔，畫面才會跟 PDF 一樣。

考生看得到的題幹只有句子、表和圖。圖上的軸名、刻度、曲線名稱留在 `[圖：…]` 標記裡：圖載入成功時標記不顯示；圖載入失敗時，頁面才顯示「圖片未能載入」和標記裡的說明。不要在題幹再寫「圖表縱軸…」、刻度列表，或用散文代替圖。

圖裡已經印出的數字不要在題幹再列一次。圓形圖的百分率、棒上的讀數、圖示裡的句子，都放進該圖的說明，只在圖片載入失敗時才出現。圖下的定義註如果已經裁進圖裡，題幹不用再寫。試卷上另印的表、以及漫畫旁仍要考生讀的引文，留在題幹。

已經有中文題幹的題也要對一次。試卷上的曲線圖、圖示、漫畫、人物插圖和商標都要裁成行內圖，放在該資料標題下面。引文可以留在題幹，方便選取；不要只因為題幹已有文字就當這題沒有圖。考生自己畫、試卷沒有印出來的圖不要裁。

對每一題 `## DSE-YYYY-P2-NN`：

1. 刪掉 `figure` 圍欄，以及單獨一行的「甲部完」「乙部完」「丙部完」「試卷完」。
2. `![說明](images/檔名.png)` 換成一行 `[圖：說明]`。`inlineDiagrams` 用同一順序，路徑寫 `diagrams/檔名.png`（檔在 `shared/diagrams/`）。
3. 去掉 `**`。`<sub>` 數字改成 Unicode 下標。GFM 表保留在題幹裡，題目卡會把它畫成表格。不要改回按欄寬對齊的純文字。
4. `questionTextChi` 和 `plainText` 設成同一段。英文 `questionTextEng`、答案、分類欄不要動。
5. 只在題幹或 `inlineDiagrams` 有變時改 `dateModified`。不要改 `schemaVersion`、`questionCount`、`exportDate`。不要重建 `database.json`。
6. 若某張圖在題末，而題幹較早寫了它的圖號（例如「圖 2」「圖二」），把 `[圖：]` 移到第一次提到該圖號的句子後面。該句若緊接着一行以「（」開頭、並寫有分數的補註，標記放在補註後面。幾張圖指向同一句，就保持原來的先後。不要把圖移到前一張圖的前面，也不要因為後面的分題才提到圖號而把已經在前面的圖往下搬。
7. 存檔：`json.dumps(..., ensure_ascii=False, separators=(',', ':'))`，檔尾不要換行。

分類欄（`concepts`、`stemPatterns`、`patterns`、類型 scalars、chapters、curriculum、`questionParts`）只走 staging，這一步不准寫。

試題專輯已更正的數字以 markdown 為準（例如 2021 年第 6 題貸款）。更正註若印在專輯題目下，就留在題幹。

## 英文卷二

英文試卷是 `shared/past-papers/DSE YYYY (Eng).pdf`，同樣沒有文字層。題目檔 `DSE-YYYY-P2-Eng.md`，評卷參考與考生表現檔 `DSE-YYYY-P2-Eng-Marking.md`。題目 id、分題、GFM 表和圖的先後跟同年中文檔對齊。句子和數字以英文 PDF 為準；跟中文印出來的數字不同時，留英文 PDF 的數字。

評卷檔的標題沿用中文，方便同一套切開規則：`## 評卷參考說明`、`## DSE-YYYY-P2-NN`、`### 答案`、`### 評卷報告`、`## 一般評論`。正文是英文。只收卷二，不收卷一選擇題答案或卷一考生表現。

圖從英文頁裁出，檔名在中文圖檔後加 `-en`（`DSE-YYYY-P2-08-fig1-en.png`）。markdown 用 `images/…-en.png`，並複製到 `shared/diagrams/`。不要覆蓋沒有 `-en` 的中文圖。`inlineDiagrams` 仍是中文圖的路徑；英文題幹的 `[圖：]` 數目和順序跟這條路徑一致，畫面才把對應的 `-en` 圖放進英文欄。

寫入題庫時只改 `questionTextEng`、`answerEng`、`markersReportEng`。`plainText` 保持跟 `questionTextChi` 相同。不要改中文題幹、中文答案、中文評卷報告、分類欄、`schemaVersion`、`questionCount`、`exportDate`。題幹清理跟中文相同：去掉 `figure` 圍欄和 `**`，`<sub>` 改成 Unicode 下標，GFM 表保留，`![說明](images/…-en.png)` 換成 `[圖：說明]`。

## 卷一

題目檔是 `DSE-YYYY-P1-Chi.md` 和 `DSE-YYYY-P1-Eng.md`。每題 `## DSE-YYYY-P1-NN`，選項留在題幹。`### 答案` 只寫題庫 `answerMC` 的字母，不要從評卷參考再抄一遍答案，也不要改 `answerMC`。

表寫成 GFM。曲線圖、示意圖裁成行內圖，不要用軸名清單代替圖。中文圖檔 `images/DSE-YYYY-P1-NN-fig1.png`，英文圖在同名後加 `-en`，並複製到 `shared/diagrams/`。`inlineDiagrams` 只記中文圖路徑。

評卷報告不是每題都有。試題專輯「考生表現」裡有書面評語的選擇題才寫進 `DSE-YYYY-P1-Chi-Marking.md` 或 `DSE-YYYY-P1-Eng-Marking.md`，標題用 `### 評卷報告`。評語加上各選項百分率；星號標在專輯標示的正確選項上。全卷平均分一類的總評放在 `## 一般評論`，不要寫進每一題。
