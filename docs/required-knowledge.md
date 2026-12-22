# 所需知識：AI 詞表、填寫、審核與定期檢討

> 作業規格。題庫欄位 `requiredKnowledge` 已接入出版社分片；詞表與已接受標註仍以私有 side-file 為準。進度與下次檢討見 [`required-knowledge-handover.md`](required-knowledge-handover.md)。  
> 既有分類欄（`concepts`／`stemPatterns` 等）仍只走 [`classification-proposals.md`](classification-proposals.md) 的人審 staging。本規格**只**覆蓋新欄「所需知識」。

## 1. 目的

為每題（卷二則為每一分題）記錄：**答對所必須會的知識點**。之後可用這份資料做篩選、相似題、弱項溫習，以及知識點地圖。

與現有欄位的分工：

| 欄位 | 記什麼 |
| --- | --- |
| `curriculumClassification`／`AristochapterClassification` | 屬於哪一課／哪一章 |
| `concepts` | 碰到哪些課題名 |
| `stemPatterns`／`patterns` | 題目外形與作答形式 |
| AI解釋 | 完整解題敘述 |
| **所需知識**（本規格） | 會了就能推出標準答案的知識點 |

工作名稱：UI 用 **所需知識**；資料鍵用 `requiredKnowledge`。正式顯示名稱可再改，鍵名一旦寫入 side-file 就不要改。

## 2. 已定決策

| 決策 | 選擇 |
| --- | --- |
| 詞表由誰界定 | **AI 先抽取、再收斂**。人不預先寫完整清單 |
| 填寫方式 | 凍結詞表後，**大多數從清單挑選**；只有清單明顯不夠才提案新增 |
| 日常審核 | **填寫 AI + 審核 AI + 規則閘門**。主人不逐題審 |
| 自動通過 | 閘門通過且填寫／審核一致 → 寫入已接受標註 |
| 例外 | 不一致、低信心、新詞、規則失敗 → 裁決 AI；仍不決 → 留在例外佇列 |
| 人的角色 | 看**定期檢討摘要**；詞表大改或錯誤率升高時才介入 |
| 儲存 | 已接受標註仍以私有 **side-file** 為準；同步腳本把內容抄入分片 `requiredKnowledge`（SCHEMA_VERSION ≥ 9）。每次定期檢討後必須再同步 |
| 地圖 | 詞表與標註穩定之後才做；節點是知識點，不是 1897 道題 |
| 舊分類欄 | 本規格不改其寫入路徑 |

同一模型可以擔任不同角色，但**填寫與審核必須用不同指示**；審核必須看到答案。能換模型更好。

## 3. 知識點粒度

一條知識點必須同時滿足：

1. **可溫習**：學生能把它當成一項可學會的內容。
2. **可重考**：至少能用於一類題，不是只描述某一題的故事。
3. **能解題**：會了這項（加上同題其他必要項）應能推出標準答案。
4. **細過課題名**：寫到操作層，不要停在 `concepts` 的課題標籤。

對照：

| 太粗（不要） | 合適 | 太細（不要） |
| --- | --- | --- |
| 貨幣供應 | M2 的組成（哪些機構的哪些存款計入） | 陳女士把定期存款轉到持牌銀行後 M2 怎樣變 |
| 總收入 | 短期停業條件：收入是否足以抵可變成本 | 餐廳禁堂食後外賣收入與經營決策 |
| 機會成本 | 持有資產的機會成本＝放棄的轉售價值 | 陳先生那部電話值 7000 元 |

卷二按**分題**標註。整題只給一組標籤，視為不合格。

每條標註分三種角色：

| 角色 | 意思 |
| --- | --- |
| `required` 必要 | 缺了就不能穩妥推出標準答案 |
| `supporting` 輔助 | 有助理解，但不是推出答案的必要條件 |
| `distractor` 干擾項相關 | 用來排除錯誤選項；MC 才常用 |

自動通過看的是 `required` 是否正確。`supporting`／`distractor` 不一致時，交裁決，不直接擋全題，除非規則閘門失敗。

## 4. 資料檔（私有 `econ-database-data`）

全部放 `shared/data/`。公開前端 repo **不**存放題目或這些 side-file 正文。

| 檔案 | 角色 |
| --- | --- |
| `required-knowledge-vocab.json` | 活詞表：定義、別名、狀態、次數、例題 |
| `required-knowledge.json` | 已接受的每題／每分題標註 |
| `required-knowledge-queue.json` | 例外佇列與未決新詞 |
| `required-knowledge-audit.jsonl` | 只追加的操作紀錄（誰、哪一輪、通過或駁回、理由） |
| `required-knowledge-review.json` | 最近一次定期檢討摘要 |

題庫分片已含 `requiredKnowledge`（SCHEMA_VERSION 9）。已接受標註的真相來源仍是 `required-knowledge.json`；改完 side-file 後跑 `shared/scripts/sync-required-knowledge-to-shards.py` 再接入。

### 4.1 詞表 `required-knowledge-vocab.json`

```json
{
  "schemaVersion": 1,
  "vocabVersion": 1,
  "status": "draft",
  "updatedAt": "",
  "items": [
    {
      "id": "rk_m2_composition",
      "label": "M2 的組成",
      "definition": "香港 M2 包括公眾持有的現金、持牌銀行的活期與儲蓄及定期存款等；有限制牌照銀行與接受存款公司的存款不計入 M2。",
      "includes": ["持牌銀行存款計入 M2", "公眾持有現金計入 M2"],
      "excludes": ["有限制牌照銀行存款", "接受存款公司存款", "M1 與 M3 的完整定義"],
      "aliases": ["貨幣供應定義二的組成"],
      "curriculumHints": ["H 貨幣與銀行"],
      "status": "canonical",
      "count": 0,
      "exemplarIds": [],
      "createdInRound": 1,
      "mergedInto": ""
    }
  ]
}
```

詞表 `status`：`draft`（尚在收斂）→ `frozen`（可供挑選填寫）→ 之後只經新詞合併才升 `vocabVersion`。

條目 `status`：

| 值 | 意思 | 填寫可否挑選 |
| --- | --- | --- |
| `canonical` | 現行可用 | 可 |
| `alias` | 已併入 `mergedInto` | 不可；改用正名 |
| `candidate` | 新詞，尚未併入凍結版 | 不可當正式標註 |
| `retired` | 停用 | 不可 |

`id` 穩定不改。顯示名可改，舊名寫入 `aliases`。

### 4.2 標註 `required-knowledge.json`

```json
{
  "schemaVersion": 1,
  "vocabVersion": 1,
  "updatedAt": "",
  "byQuestion": {
    "DSE-2015-P1-30": {
      "questionId": "DSE-2015-P1-30",
      "scope": "question",
      "required": ["rk_m2_composition", "rk_deposit_transfer_money_supply"],
      "supporting": ["rk_three_tier_banks"],
      "distractor": ["rk_cash_deposit_m2"],
      "confidence": "高",
      "vocabVersion": 1,
      "filledBy": "fill-agent",
      "reviewedBy": "review-agent",
      "acceptedAt": "",
      "roundId": ""
    }
  }
}
```

卷二：

```json
{
  "questionId": "DSE-2012-P2-13",
  "scope": "parts",
  "parts": [
    {
      "label": "a",
      "required": ["rk_required_reserve_ratio"],
      "supporting": ["rk_excess_reserves"],
      "distractor": [],
      "confidence": "高"
    }
  ]
}
```

只存詞表 `id`，不存自由句子。顯示時用詞表 `label`。

### 4.3 佇列與紀錄

例外列至少包含：`questionId`、`partLabel`（可空）、`reason`、`fill`、`review`、`gateErrors[]`、`status`（`open`／`adjudicated`／`deferred`）、`roundId`。

新詞提案至少包含：建議 `label`、`definition`、`includes`／`excludes`、例題 id、為何現有詞表不夠、`status`（`candidate`／`merged`／`rejected`）。

## 5. 流程

```mermaid
flowchart TD
  Extract[抽取 AI：每題寫候選知識句]
  Merge[收斂 AI：合併成詞表 + 定義]
  Freeze[凍結 vocabVersion]
  Fill[填寫 AI：只挑 canonical id]
  Gate[規則閘門]
  Review[審核 AI：對照答案]
  Agree{一致且閘門通過?}
  Accept[寫入 required-knowledge.json]
  Judge[裁決 AI]
  Queue[例外佇列]
  Digest[定期檢討摘要]
  NewVocab[新詞合併 → 升 vocabVersion]

  Extract --> Merge --> Freeze --> Fill --> Gate --> Review --> Agree
  Agree -->|是| Accept
  Agree -->|否| Judge
  Judge -->|可決| Accept
  Judge -->|不可決| Queue
  Fill -->|提案新詞| NewVocab
  NewVocab --> Freeze
  Accept --> Digest
  Queue --> Digest
```

### 5.1 第 0 輪：AI 界定詞表

1. **抽取。** 逐題讀題幹、答案；有評卷報告則一併讀。卷二按分題。輸出候選知識句，允許自由表述。可參考現有 `concepts`、課程分類，但輸出必須是解題知識，不是課題名複本。
2. **收斂。** 把候選句合併成詞表條目。近義合併；過粗則拆開；過細且不能重考則併回可重考的一條。每條補齊 `definition`／`includes`／`excludes`／例題。
3. **凍結。** `status: frozen`，`vocabVersion: 1`。此後填寫只挑 `canonical`。

第 0 輪結束時，詞表應明顯細過現有 210 個 `concepts`，又明顯少過「一題一條」。若大量條目只出現一次，先再合併，不要開始全庫填寫。

### 5.2 填寫

輸入：題目、答案、評卷資料（如有）、現行凍結詞表（`id`＋`label`＋`definition`＋`excludes`）、鄰近已填例題（如有）。

輸出：只含詞表 `id` 的 `required`／`supporting`／`distractor`，加 `confidence`（`高`／`中`／`低`）。

規則：

- 先挑選，後考慮新增。
- 必要項以「能否推出標準答案」為準，不以題幹出現過哪些詞為準。
- 不得把 `concepts` 原樣複製成所需知識，除非該課題名本身已達第 3 節粒度（這種情況應少見）。
- 清單不夠時，可附一條新詞提案；該題標註仍先用最接近的現有 id，並標 `confidence: 低`，整題進例外。
- 缺答案又缺可用評卷資料：不填正式標註，進例外，理由 `missing_answer`。

### 5.3 審核

審核 AI **不得**看到填寫理由以外的「請同意」暗示；應獨立重做一次挑選，再與填寫結果比對。

必查：

1. 必要知識是否足以推出標準答案。
2. 有沒有漏掉解題關鍵步驟所需的知識。
3. 有沒有把題幹出現過的詞全部標上。
4. 有沒有用錯近義項，或踩到某條的 `excludes`。
5. MC 的干擾項知識是否誤標成 `required`。
6. 卷二是否按分題、且沒有把後續分題的知識提前算進前一分題的必要項（除非該分題本身就要用）。
7. 是否把課題名當成知識點。

審核輸出：獨立標註、`agree`／`disagree`、不同意的具體 id、是否建議新詞。

### 5.4 規則閘門（不靠模型自覺）

任一失敗即不可自動通過：

| 檢查 | 條件 |
| --- | --- |
| 詞表 | 所有 id 存在且為 `canonical`；`vocabVersion` 與現行凍結版一致 |
| 非空 | 有答案的題／分題，`required` 至少 1 條 |
| 數量 | MC：`required` 1–4，`supporting` 0–3，`distractor` 0–3。文字題每一分題：`required` 1–5，`supporting` 0–3 |
| 角色不重疊 | 同一 id 不可同時出現在兩個角色 |
| 範圍 | MC／無分題：`scope: question`。有分題：`scope: parts`，且每個已填分題都有標註 |
| 新詞 | 正式標註不得含 `candidate` id |
| 答案 | `missing_answer` 不得寫入已接受檔 |

數量上限是 v1 預設。試填後若系統性過嚴或過鬆，只改本表，不改「必要項必須能解題」這條。

### 5.5 自動通過

同時成立才寫入 `required-knowledge.json`：

1. 規則閘門通過。
2. 填寫與審核的 `required` 集合相同。
3. 雙方 `confidence` 都不是 `低`。
4. 沒有未決新詞提案。
5. 審核結論為 `agree`。

`supporting`／`distractor` 不同但 `required` 相同：交裁決 AI 一次；裁決後以裁決結果寫入，並記 audit。

### 5.6 裁決與例外

裁決 AI 看到題目、答案、填寫、審核、閘門錯誤。只能：

- 接受其中一方的 `required`；或
- 給出第三份仍全部來自現行 `canonical` 的標註；或
- 維持例外，理由寫明。

裁決後仍須再過規則閘門。新詞不得由裁決直接寫成 `canonical`。

例外佇列留給定期檢討，不要求主人日常清空。

### 5.7 新詞

新詞是少數路徑。一批填寫裡，若超過 **10%** 的題提案新詞，停止該批，先回收斂詞表。目標是長期低於 **5%**。

新詞合併步驟：

1. 能併入現有條目 → 加別名，不新增。
2. 確實是新的可重考知識 → 寫成 `canonical`，`vocabVersion` +1。
3. 過細或只描述一題 → 拒絕，必要時改寫較近的現有定義。
4. 升版後，只重填受影響的題（用到被合併／改定義的 id，或當時因缺詞而進例外的題）。

## 6. 提示要點

以下是角色指示必須包含的要點，不是逐字 prompt。

### 抽取

- 根據**標準答案**反推：考生最少要會什麼才寫得出／選得出這個答案。
- 每條候選寫成可重考的知識，不寫故事細節。
- 標出你不確定的地方。

### 收斂

- 合併近義；拆開過粗課題名。
- 每條給定義、包含、不包含。
- 禁止只改寫 `concepts` 清單交差。
- 輸出合併表：舊候選 → 詞表 id。

### 填寫

- 只准輸出詞表 id。
- 先讀定義與 `excludes`，再挑選。
- `required` 寧少勿濫，但必須夠推出答案。
- 不要為了用盡詞表而加項。

### 審核

- 先獨立挑選，再比較。
- 用答案檢查，不用「看起來相關」檢查。
- 不同意時指出缺哪一條、多哪一條。

### 定期檢討

- 只根據摘要數字、抽樣題、詞表 diff 下判斷。
- 結論只能是：維持、重填某批、合併某幾條、或暫停新批。

## 7. 定期檢討

定期檢討每月一次。每輪產出 `required-knowledge-review.json`，摘要必須能在一頁內看完。下次日期寫在 [`required-knowledge-handover.md`](required-knowledge-handover.md)。

### 7.1 必備數字

| 指標 | 算法 | v1 警戒 |
| --- | --- | --- |
| 覆蓋率 | 有已接受標註的題數／應填題數 | 全庫輪結束時低於 90% |
| 自動通過率 | 未經裁決即通過的題數／本輪處理題數 | 低於 70% |
| 填寫／審核 `required` 一致率 | 集合完全相同的題數／本輪處理題數 | 低於 75% |
| 新詞提案率 | 提案新詞的題數／本輪處理題數 | 高於 10%（應已停批） |
| 一次詞比例 | `count == 1` 的 canonical 條數／canonical 條數 | 高於 25% |
| 例外未決數 | `status: open` | 持續上升且無裁決 |
| 平均每題必要項 | 已接受列的 `required` 平均條數 | MC 長期接近上限 4，或大量為 1 且抽樣顯示過粗 |
| 與 `concepts` 重合度 | 必要項 `label` 與該題 `concepts` 用字完全相同的比例 | 高於 60%（新欄可能退化成課題名） |
| 缺答案未填 | `missing_answer` 題數 | 只記錄，不當作模型失敗 |

答對率、考生表現可作對照，但覆蓋不全（答對率目前只約三分之一題有），**不**列入自動通過條件。

### 7.2 抽樣

每輪至少 20 題，分層：

- 高頻知識點 5 題
- 低信心或曾經裁決 5 題
- 卷二多知識點 5 題
- 隨機 5 題

每題只記錄：id、必要項是否足以解題、有無濫標、詞表粒度是否合適。

### 7.3 摘要結論

檢討輸出固定四選一：`keep`／`refill_batch`／`merge_vocab`／`halt`。並附詞表新增、合併、停用清單。

主人若看摘要，只看：結論、警戒指標、抽樣失敗題、詞表 diff。不需要重看全庫。

## 8. 起步次序

1. 建 side-file 空殼與 audit。
2. 跑第 0 輪抽取與收斂，凍結 `vocabVersion: 1`。
3. 試填 40–50 題：MC 與卷二都要有，並盡量包括有／無答對率的題。
4. 看一致率、新詞率、與 `concepts` 重合度、抽樣是否過粗。不達標先修詞表或提示，不開全庫。
5. 達標後全庫填寫；雙 AI 一致且閘門通過的列自動寫入 side-file。
6. 做第一次定期檢討。
7. 其後才做知識點地圖與篩選接入。

試填與全庫都寫 side-file，不寫 `database-hkeaa.json`／`database-aristo.json`。

2026-12-22 的實際進度：第 1–3 步已完成；試填未達第 4 步警戒線。主人其後指示繼續全庫填寫，並在結果未完美時併入 `main`，之後靠定期檢討改善。第 5–6 步已有第一版全庫標註，但第二波一致率與自動通過率仍低於警戒，檢討結論為 `refill_batch`，20 題抽樣尚未補上。第 7 步尚未開始。後續步驟與下次日期見 [`required-knowledge-handover.md`](required-knowledge-handover.md)。

## 9. 不做的事

- 不把 k-means 或其他分群結果寫成新的官方分類欄。
- 不在第 0 輪之前畫地圖。
- 不讓填寫 AI 自由寫句子進已接受檔。
- 不把本規格默默套到 `concepts`／`stemPatterns` 的人審路徑。
- 不在公開 repo 寫入題目正文或 side-file 實值。

## 10. 之後實作時要動的地方

本檔落地成系統時，同一變更需要：

- 私有資料 repo 建立第 4 節各檔
- Apps Script 讀寫 side-file 的 action（若走現有代理）
- 前端若要顯示所需知識，再補模組與 `.kb.md`
- 根 `AGENTS.md` 在真正有模組後，把知識檔掛進地圖

在那之前，代理只按本規格跑資料作業，不改題庫分片。
