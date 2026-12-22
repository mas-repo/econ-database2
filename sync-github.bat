@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

echo 同步 econ-database2（mas-repo/econ-database2）
echo 會先提交本機改動，必要時先拉下 GitHub 的新提交，再推送，最後再拉一次。
echo 不會強制推送，也不會推送到 fork（OutliersEcon/econ-database2）。
echo GitHub CLI 只會切換到 Mascellaneous，不會切到其他帳戶。
echo.

where git >nul 2>&1
if errorlevel 1 (
  echo 找不到 git。
  goto :fail
)

where gh >nul 2>&1
if errorlevel 1 (
  echo 找不到 GitHub CLI。
  goto :fail
)

git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 (
  echo 這個資料夾不是 Git 儲存庫。
  goto :fail
)

for /f "delims=" %%B in ('git rev-parse --abbrev-ref HEAD') do set "BRANCH=%%B"
if /I not "%BRANCH%"=="main" (
  echo 目前分支是 %BRANCH%，這個檔只同步 main。
  goto :fail
)

if exist ".git\MERGE_HEAD" (
  echo 上一次合併尚未完成（可能有未處理的衝突）。請先處理衝突並完成合併，再重新執行。本機改動沒有被丟棄。
  goto :fail
)
if exist ".git\rebase-merge" goto :rebasing
if exist ".git\rebase-apply" goto :rebasing

for /f "delims=" %%U in ('git remote get-url origin') do set "ORIGIN_URL=%%U"
echo %ORIGIN_URL% | findstr /I /C:"mas-repo/econ-database2" >nul
if errorlevel 1 (
  echo origin 不是 mas-repo/econ-database2，已停止，沒有推送。
  echo 目前 origin：%ORIGIN_URL%
  goto :fail
)

gh auth switch --hostname github.com --user Mascellaneous >nul 2>&1
if errorlevel 1 (
  echo 無法切換到 GitHub 帳戶 Mascellaneous。
  goto :fail
)
echo 已使用 GitHub 帳戶 Mascellaneous。

git add -A
if errorlevel 1 (
  echo 加入本機改動失敗。
  goto :fail
)

git diff --cached --quiet
if errorlevel 1 (
  for /f "delims=" %%T in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH:mm"') do set "STAMP=%%T"
  git commit -m "同步本機改動 %STAMP%"
  if errorlevel 1 (
    echo 提交本機改動失敗。
    goto :fail
  )
  echo 已提交本機改動。
) else (
  echo 沒有需要提交的本機改動。
)

git fetch origin
if errorlevel 1 (
  echo 無法從 GitHub 取得最新內容。請確認網路，以及 Mascellaneous 是否已登入並可存取 mas-repo/econ-database2。
  goto :fail
)

call :counts
if not defined AHEAD (
  echo 無法判斷本機和 GitHub 的差異。
  goto :fail
)
echo 本機領先 %AHEAD% 個提交，落後 %BEHIND% 個提交。

if not "%BEHIND%"=="0" (
  echo GitHub 有本機還沒有的提交，先拉到本機。
  git pull --no-rebase --no-edit origin main
  if errorlevel 1 (
    echo 拉取失敗。如果出現衝突，請先處理衝突，再重新執行。本機改動沒有被丟棄。
    goto :fail
  )
  echo 已將 GitHub 內容拉到本機。
)

git push origin main
if errorlevel 1 (
  echo 推送到 GitHub 失敗。沒有使用強制推送。
  goto :fail
)
echo 已推送到 GitHub。

git pull --ff-only origin main
if errorlevel 1 (
  echo 推送後再拉取失敗。
  goto :fail
)

git fetch origin
call :counts
if not "%AHEAD%"=="0" goto :notsynced
if not "%BEHIND%"=="0" goto :notsynced

echo.
echo 完成。本機和 GitHub 的 main 已同步。
git log -1 --oneline
pause
exit /b 0

:rebasing
echo 目前正在進行 rebase，請先完成或取消 rebase，再重新執行。
goto :fail

:notsynced
echo 同步後本機和 GitHub 仍不一致。本機領先 %AHEAD% 個提交，落後 %BEHIND% 個提交。
goto :fail

:counts
set "AHEAD="
set "BEHIND="
for /f "tokens=1,2" %%A in ('git rev-list --left-right --count HEAD...origin/main') do (
  set "AHEAD=%%A"
  set "BEHIND=%%B"
)
exit /b 0

:fail
echo.
echo 同步沒有完成。
pause
exit /b 1