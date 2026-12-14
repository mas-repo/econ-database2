# user-settings.js — 顯示偏好

## 流程

題目列表「顯示偏好」和「用戶設定」寫同一份 `display`：

| 欄位 | 值 | 效果 |
| --- | --- | --- |
| `lang` | `zh`／`en`／`both` | `body.user-lang-*`。藏 `.q-lang-en` 或 `.q-lang-zh` |
| `view` | `full`／`practice`／`check`／`marking` | 完整、練習（只看題目）、對答案（藏評卷報告）、評卷（藏題目） |
| `layout` | `stack`／`columns` | 只在 `lang === both` 時加 `user-layout-columns`，中英並排 |

列表上的按鈕只呼叫 `applyDisplay`，不重繪題目，所以不跳回第 1 頁，已展開的區塊保持原狀。登入後仍經 `saveUserSettings` 同步。

預設是雙語、完整、上下，跟舊畫面一樣。

## 修改史

- 2026-12：語言從設定視窗搬到題目列表，並加上檢視模式和雙語並排。
