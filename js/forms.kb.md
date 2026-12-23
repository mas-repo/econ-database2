# forms.kb.md — 新增／編輯題目表單

> 程式：`js/forms.js`  
> 表單結構：`js/templates/template-form.js`  
> 題目卡上的分題列：[`render.kb.md`](render.kb.md)

## 流程

1. `toggleForm` 打開「新增題目」時清空表單。`editQuestion` 把既有題目填回表單，標題改為「編輯題目」。
2. 儲存寫入本機 `storage.addQuestion`（新增）或 `storage.updateQuestion`（編輯），然後 `refreshViews`。若有 `maybeAutoSyncQuestions`，再嘗試自動同步。刪除先確認，再 `storage.deleteQuestion`。
3. 編輯時先複製既有列，再覆寫表單上的欄位，避免清掉表單沒有的欄（例如 original 圖、`plainText`、`source`）。
4. 「分題」區塊是 `#question-parts-fieldset`。題目類型為 `MC` 時，`syncPartsFieldsetVisibility` 把它藏起來（`hidden`，並設 `display: none`）。改為「文字題 (SQ/LQ)」才顯示。
5. 類型下拉的 `onchange`、`clearForm`、`editQuestion`，以及載入時若該區塊已在頁面上，都會再同步一次顯示。新增表單的類型預設是 MC，所以一開始看不到分題區塊。
6. 儲存時若類型是 `MC`，分題狀態固定為 `none`，不讀被藏起來的分題選項，`questionParts` 寫成空陣列。非 MC 才依「尚未輸入／沒有分題／有分題」讀取；選了「有分題」但沒有任何分題列時，會提示並停止儲存。

## 架構取捨

| 選項 | 選擇 | 原因 |
| --- | --- | --- |
| MC 的分題欄 | 整段隱藏 | MC 沒有分題。題目卡同樣不顯示 MC 的「分題」列 |
| MC 儲存時的分題狀態 | 固定 `partsStatus: none`，並清空 `questionParts` | 隱藏欄位裡若仍留着「有分題」，不應被存回去 |
| 新增時題目 ID 重複 | 直接拒絕 | IndexedDB 的 keyPath 是 id，重複寫入會丟 ConstraintError |

## 修改史

- 2026-12-22：MC 不顯示「分題」欄。儲存 MC 時把分題狀態寫成沒有分題（PR #120）。

## 待辦

無。

## 文字版 E2E

打開「新增題目」。類型預設為 MC 時，不應看到「分題」區塊。改成「文字題 (SQ/LQ)」後，應出現分題狀態與分題列。再改回 MC，該區塊應消失。

編輯一題 MC 並儲存。該題的 `partsStatus` 應為 `none`，且沒有分題。題目卡上的 MC 也不顯示「分題」列。

編輯一題 SQ/LQ，選「有分題」但不填任何分題列就儲存。應提示至少填寫一列，或改為「尚未輸入」／「沒有分題」。
