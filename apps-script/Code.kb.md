# Code.kb.md — Apps Script 核心行為

> 程式：`apps-script/Code.gs`（單檔；頂部 comment map + `// ===` 區塊）  
> 人類長文：[`README.md`](README.md)

## 流程

### 分類提案

```mermaid
sequenceDiagram
  participant Agent
  participant AS as Code.gs
  participant St as classification-proposals.json
  participant Bank as owning publisher shard

  Agent->>AS: submitClassificationProposal
  AS->>St: upsert pending by questionId
  Note over AS,St: pending≥200 → paused:true<br/>仍 ok（軟暫停）
  AS-->>Agent: ok / paused / pendingCount

  Note over Agent,Bank: 之後由人審
  participant Admin
  Admin->>AS: approveClassificationProposal
  AS->>Bank: shard-aware patch
  AS->>St: 移除已通過欄／列
  AS-->>Admin: ok + question
```

- Blank-only 欄位：題庫已有值 → `blank_only_filled`（`confirmOverwrite` 無效）  
- Always-eligible：已有值或 `reviewedByAI==='Y'` → 需 `confirmOverwrite`  
- 分題提案：平行的 `proposeQuestionParts`／`approveQuestionPartsProposal` 路徑
- **`.37` `flushStagingApprovals`**：mixed parts＋class approve／reject；**validate-all → 每檔一次寫**；cap **50**；整批一個 `takeGitSlot_`＋script lock；`needsConfirm` 唔寫；提案已消失 → `noop`；**marks=0 非 blank**
- Approve 寫入經 `writeBankFilePayload_` → `githubWriteText_`（大於 Contents 上限則走 Git Data API）。此函式缺失時，讀分片仍成功，但通過審批會回 `github_error`。

## 架構取捨／決策

| 選項 | 選擇 | 原因 |
| --- | --- | --- |
| 分類直寫 bank | **禁止**；staging 檔 | 人審閘門；可軟暫停 |
| Soft pause | ≥**200** pending 仍接受 | 不堵 agent；提醒協調者 |
| 大檔讀取 | 短命 read token + 直打 GitHub | 避開 Apps Script 回傳體積／逾時 |
| 題庫讀寫 | **shards-only**（mock→hkeaa+aristo；否則 hkeaa） | combined `database.json` 已停用 |
| 對帳 | `reconcileBankShards`（admin，API only，無 UI 按鈕） | 題數／schema／id digest／重疊；不讀 combined |
| 寫入 | 一律 Apps Script + `GITHUB_TOKEN` | 前端永不持寫入 PAT |
| Hub flush 批次（.37） | `flushStagingApprovals` 一鎖驗證後寫 | 避免 N 次 commit／半寫 bank；rate limit 以整批計 |
| 單檔 Code.gs | 維持單檔 + 地圖註解 | 部署簡單；用 banner 導航 |

## Deploy／clasp

- **scriptId（bound 專案）：** `1M1CO1YpfpzSHL7n8g5H-8zpxAP0diXLXkss0Bf6a-5UtsNwOElZTfFx_`  
- **Web app deployment id（／exec）：** `AKfycby6oxvp0-vcGRfB2zwXQxpKEnPrqqIfp86G2HMZj_Zbv4okxUtBSbCHjhwAX28ZZ_ED`（改 Code.gs 後需 New version／clasp redeploy；前端 `js/config.js` 的 `POE_PROXY_WEB_APP_URL` 必須指向同一 `/exec`）  
- **D4–D12：** 合併本 PR 後必須 redeploy 上述 deployment，線上舊碼才會停止寫 combined。此雲端環境沒有 clasp 憑證，無法代為部署。  
- 合併改到 `Code.gs` 後必須 **Manage deployments → Edit → New version**（保留同一 `/exec` URL），或 `clasp push` 後部署新版本。  
- **只改 Script properties** → 立即生效；**改程式碼** → 舊 deployment 仍跑舊碼。  
- 註解-only 變更可不 redeploy（無 runtime 差）。

## 修改史（決策型）

| 方向 | 說明 |
| --- | --- |
| 引入 classification staging | 取代 Python 直寫；archive 舊腳本 |
| Soft pause 200 | backlog 信號而非硬拒 |
| Approve 多分欄／blank-only | 與前端 hub 對齊 |
| Shard-aware bank patch | 與 Phase 3 上傳模型一致 |
| flushStagingApprovals | validate-all；ok 一次寫 bank／proposals；cap 50 |
| D2 shards-only download | `handleGitDownload_` 讀 publisher shards 再 merge；缺 shard 回錯誤 |
| D4–D6／D9／D11 | schema 與 approve 只碰分片；`reconcileBankShards`；拒絕 combined 上傳 |
| Approve 寫分片 | 還原被 D4–D12 誤刪的 `writeBankFilePayload_`；缺此函式時 approve／flush 會在寫 shard 時變成 `github_error` |

## 待辦

- [ ] Code.gs 體積持續增大 — 若拆檔需同時改 clasp／部署慣例  
- [ ] 確認 clasp `.clasp.json` 是否入庫（通常 **不** commit；本機配置）

## 文字版 E2E 測試描述

1. 以 githubSync／admin 呼叫 `submitClassificationProposal` 寫入一題 concepts → staging 有 pending；bank 未變。  
2. 堆到 ≥200 pending 再 submit → `ok:true` 且 `paused:true`。  
3. Admin approve 一欄 → 該欄只進 owning shard（另一片與 combined 都不寫）；staging 該欄消失。  
4. Blank-only 對已填 bank 欄 approve → `blank_only_filled`。  
5. 改 `Code.gs` 後若未 New version，舊客户端行為不變（驗證 redeploy 習慣）。  
6. Admin POST `reconcileBankShards`（無 UI 按鈕）→ 回傳兩邊題數與 `consistent`，body 不含題幹、不含 `database.json`。
