# 保健食品白話站 + LINE 小幫手

給長輩看的保健食品說明網頁，和可以判讀廣告訊息的 LINE 機器人。兩個放在同一個 Cloudflare 專案，一次上線，共用一個網址。

| 位置 | 內容 |
|---|---|
| `docs/` | 網頁、資料和語音。改文字只改 `docs/data.js` |
| `src/index.js` | LINE 機器人 |
| `test/` | 機器人的自動測試 |
| `台語語音稿.md` | 17 段台語語音的逐字稿 |

## 上線步驟（不用打指令）

### 1. 放上 GitHub
1. 打開 https://github.com/new ，Repository name 填 `supplement-guide`，按 Create repository。公開或私人都可以。
2. 在新頁面按 **uploading an existing file**，把這個資料夾**裡面的所有東西**拖進去，按 Commit changes。

### 2. 部署到 Cloudflare
1. 到 https://dash.cloudflare.com 註冊並登入，打開 **Workers & Pages** → **Create application** → **GitHub**，選 `supplement-guide`。
2. 專案名稱要是 `supplement-guide`，其他設定不用改，按 **Save and Deploy**。
3. 完成後會得到 `https://supplement-guide.你的名稱.workers.dev`，打開就是網頁。

### 3. 申請 LINE 官方帳號
1. 在 https://entry.line.biz/form/entry/unverified 建立官方帳號。
2. 在 https://manager.line.biz 的設定裡啟用 Messaging API，選一個 Provider（選定後不能改）。

### 4. 把密鑰填進 Cloudflare
在 Cloudflare 打開 `supplement-guide` → **Settings** → **Variables and Secrets**，新增三筆，類型都選 **Secret**：

| 名稱 | 從哪裡拿 |
|---|---|
| `LINE_CHANNEL_SECRET` | https://developers.line.biz/console/ → 你的 channel → Basic settings → Channel secret |
| `LINE_CHANNEL_ACCESS_TOKEN` | 同一個 channel → Messaging API → Channel access token，按 Issue |
| `ANTHROPIC_API_KEY` | https://platform.claude.com 建立 API key，要先有額度 |

密鑰只貼在這裡。不要寫進檔案、不要放上 GitHub、不要貼在聊天裡。還沒有 `ANTHROPIC_API_KEY` 也能先測，機器人會改用關鍵字檢查。

### 5. 接上 LINE
1. 在 LINE Developers 的 Messaging API 分頁，把 Webhook URL 填成 `https://你的網址/webhook`，按 **Verify**，出現 Success 後打開 **Use webhook**。
2. 在 https://manager.line.biz 關掉「加入好友的歡迎訊息」和「自動回應訊息」。
3. 打開 `https://你的網址/status`，四項都是 ✅ 就完成了。
4. 用 LINE 掃 Messaging API 分頁的 QR code 加好友，傳一段廣告文字和一張截圖試試。

網頁上的「傳給小幫手看」按鈕會自動帶到你的官方帳號，不用另外改。

## 個人模式和群組模式
同一個官方帳號、同一套程式，會自動分辨訊息從哪裡來。

| | 一對一聊天 | 群組 |
|---|---|---|
| 什麼時候回 | 每則都回 | 有人叫「小幫手」，或訊息像保健品廣告、詐騙 |
| 回覆方式 | 完整說明、網址、台語語音、「傳給家人」按鈕 | 簡短提醒和一個網址，紅燈時加一段台語語音 |

要用群組模式，請在 LINE Developers 的 Messaging API 分頁打開 **Allow bot to join group chats**，再把官方帳號邀進群組。一個群組同時只能有一個官方帳號。

**隱私：** 群組訊息會先在程式裡比對關鍵字。只有像廣告、或有人叫「小幫手」的那一則才會交給 AI，其他訊息不送出、也不保存。機器人加入群組時會自己說明這件事。

## 之後要修改
改好的檔案進到 GitHub 的 `main`，Cloudflare 就會自動重新上線。

## 要知道的限制
- 每則訊息獨立判斷，機器人不記得上一句。
- 群組裡的圖片不會自動檢查，要有人用「回覆」引用那張圖並打「小幫手」，或單獨傳給機器人。
- AI 出錯或超過 22 秒時，改用關鍵字檢查並註明。
- Cloudflare 免費方案每天 10 萬次請求，每次 10 毫秒運算時間。很大的圖片可能失敗，請改傳文字。
- 機器人使用 Claude Opus 5.6，Anthropic 會保留資料 30 天。AI 拒答時會自動換另一個 Claude 模型。
- 任何人加好友都會用到你的 AI 額度。建議不要打開自動加值。
- 產品價格引用自 NutrientCompare，是抄錄當時的數字。正式公開前，請寫信到 hello@nutrientcompare.com 取得同意。
- 台語語音由陽明交通大學台語語音合成網站（http://tts001.ivoice.tw:8804/ ）產生，不得大量用於商用，商業需求請洽長問科技。
- 醫療內容還沒有請專業人員審過。

## 給開發者
```bash
npm install
npm test        # 測試
npm run dev     # 在自己的電腦試跑，密鑰放 .dev.vars
npm run voice   # 換過 docs/audio/ 的 MP3 之後執行
```
