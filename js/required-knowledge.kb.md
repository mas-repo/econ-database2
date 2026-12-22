# required-knowledge.kb.md — 所需知識（題庫欄位）

> 程式：`js/required-knowledge.js`  
> 規格：[`docs/required-knowledge.md`](../docs/required-knowledge.md)  
> 交接：[`docs/required-knowledge-handover.md`](../docs/required-knowledge-handover.md)  
> 資料 SOP：私有 repo `shared/data/REQUIRED_KNOWLEDGE_SOP.md`  
> 同步腳本：私有 repo `shared/scripts/sync-required-knowledge-to-shards.py`

## 資料流

```mermaid
flowchart LR
  Side[required-knowledge.json<br/>已接受標註] --> Sync[sync-required-knowledge-to-shards.py]
  Sync --> Shards[database-hkeaa / aristo<br/>question.requiredKnowledge]
  Vocab[required-knowledge-vocab.json] --> FE[RequiredKnowledge.load]
  Shards --> FE
  FE --> UI[題目卡顯示 + 篩選]
  FE --> ST[統計 tab：所需知識分組維度]
```

- 題庫欄位鍵：`requiredKnowledge`。UI 名：**所需知識**。
- 欄位只存詞表 `id`（`scope` + `required`／`supporting`／`distractor`，或 `parts[]`）。不存填寫／審核過程欄。
- 顯示與篩選用詞表 `label`；缺 label 時顯示 id。
- 每次定期檢討更新已接受標註後，**必須再跑同步腳本**把分片接上。

## 篩選

- Shared Filter Contract tri-state key：`requiredKnowledge`（與 `concepts` 同 OR／尚未輸入語意）。
- 選項值是 **label**（與題目卡 clickable tag 的 `data-value` 一致）。
- `isModalFieldEmpty`：沒有任何 id。

## 統計

- 「統計」tab 的分組維度之一（`STAT_TABS.requiredKnowledge`，見 `js/stats-explore.kb.md`）。
- 沒有任何 id 的題目歸入「尚未輸入」；跳轉套用 `requiredKnowledge: __empty__`。

## 架構取捨

| 選項 | 選擇 | 原因 |
| --- | --- | --- |
| 欄位放分片 vs 只讀 side-file | **放分片** | 主人要求加入欄位並接入；篩選／顯示與既有 concepts 一致 |
| 篩選 key 用 id 或 label | **label** | 與 concepts／clickable tag UX 一致；label 來自凍結詞表 |
| 詞表載入 | 短命 read token → `data/required-knowledge-vocab.json` | 與 AI解釋 index 相同 read-path |
