# 保健食品白話站 + LINE 機器人「保健食品照妖鏡」

給長輩看的保健食品說明網頁，和可以判讀廣告訊息的 LINE 機器人。兩個放在同一個 Cloudflare 專案，一次上線，共用一個網址。

| 位置 | 內容 |
|---|---|
| `docs/` | 網頁、資料和語音。改文字只改 `docs/data.js` 和 `docs/more.js` |
| `docs/data.js` | 最常見的 12 種保健食品，有產品比較和台語語音 |
| `docs/more.js` | 另外補上的種類，只有白話說明；還有「廣告說可以顧哪裡」的分類 |
| `docs/compare.html`、`docs/products.js` | 產品比較頁、36 個產品頁、「有在吃藥」頁，和它們的資料 |
| `src/index.js` | LINE 機器人 |
| `src/admin.js` | 監控後台 `/admin`：登入、計數、健康檢查 |
| `src/menu.js`、`docs/menu.png` | LINE 聊天室下面的四格選單 |
| `src/alerts.js` | 政府警告過「產品本身有問題」的名單 |
| `docs/ads.txt`、`docs/ads.js` | 被政府處罰過的廣告，和比對名稱的規則 |
| `docs/reg.txt`、`tools/reg.mjs` | 政府登記的產品成分，和整理這份資料的工具 |
| `tools/ads.mjs`、`tools/csv.mjs` | 把食藥署的資料檔整理成 `docs/ads.txt` |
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
在 Cloudflare 打開 `supplement-guide` → **Settings** → **Variables and Secrets**，新增三筆，類型都選 **Secret**。AI 金鑰兩種擇一：

| 名稱 | 從哪裡拿 |
|---|---|
| `LINE_CHANNEL_SECRET` | https://developers.line.biz/console/ → 你的 channel → Basic settings → Channel secret |
| `LINE_CHANNEL_ACCESS_TOKEN` | 同一個 channel → Messaging API → Channel access token，按 Issue |
| `GEMINI_API_KEY`（有免費額度） | https://aistudio.google.com/apikey 按 Create API key。Google 規定滿 18 歲才能使用 |
| 或 `ANTHROPIC_API_KEY`（要付費） | https://platform.claude.com 建立 API key，要先有額度 |

密鑰只貼在這裡。不要寫進檔案、不要放上 GitHub、不要貼在聊天裡。還沒有 AI 金鑰也能先測，機器人會改用關鍵字檢查。兩種 AI 金鑰都填時，會用 Claude。

### 5. 接上 LINE
1. 在 LINE Developers 的 Messaging API 分頁，把 Webhook URL 填成 `https://你的網址/webhook`，按 **Verify**，出現 Success 後打開 **Use webhook**。
2. 在 https://manager.line.biz 關掉「加入好友的歡迎訊息」和「自動回應訊息」。
3. 打開 `https://你的網址/status`，每一項都是 ✅ 就完成了。這時也會自動裝上四格選單。
4. 用 LINE 掃 Messaging API 分頁的 QR code 加好友，傳一段廣告文字和一張截圖試試。

網頁上的「傳給小幫手看」按鈕會自動帶到你的官方帳號，不用另外改。

## 監控後台
網址是 `https://你的網址/admin`。可以看網站和機器人正不正常、每天的網頁瀏覽和 LINE 查證次數、各種燈號有幾次、哪一種保健食品最多人看。

**設定帳號密碼：** 在 Cloudflare 的 **Settings → Variables and Secrets** 新增 `ADMIN_USER` 和 `ADMIN_PASSWORD`，類型選 **Secret**。這個專案是公開的，帳號密碼不要寫進檔案。改密碼也是在這裡改，改完以後所有人都要重新登入。

- 只記次數。不記訊息內容、LINE 帳號、搜尋的字，也不記是誰看了網頁。輸入密碼時，來源 IP 會先變成代碼，只用來擋猜密碼，成功登入就刪掉，其他的在 15 分鐘後下一次有人登入時刪掉。
- 15 分鐘內輸入 5 次還沒成功，會先擋住。登入後 7 天內不用再登入。
- 每 30 分鐘自動檢查一次。AI 只檢查金鑰和連線，免費額度有沒有用完，要看「今天的機器人」那一段的失敗次數。
- 檢查程式和網站放在同一個地方，所以整個 Cloudflare 都壞掉時，這裡不會通知。
- 計數存在 Cloudflare 的 Durable Object，免費方案每天可以寫入 10 萬筆。

## 認得更多產品

有人傳產品名稱，機器人和網頁都會查政府的登記資料，找出主要成分，再說那個成分有沒有用。

- 找到：說出主要成分、有沒有用，並註明「有登記不代表有效」。有小綠人標章的，會寫出核准的功效。
- 名稱只像一部分：列出很像的名稱，請對方看瓶子上的全名。
- 找不到，AI 也看不出成分：直接說「我不認識這個產品」，請對方拍包裝背面的成分，或拿去問藥師。

資料是食藥署的三份開放資料，2027 年 1 月 2 日下載，共約 9,300 個產品：
[健康食品](https://data.gov.tw/dataset/6951)、[進口錠狀膠囊食品](https://data.gov.tw/dataset/9047)、[國產維生素類錠狀膠囊食品](https://data.gov.tw/dataset/9046)。
國產的飲品、粉包和一般膠囊不用登記，所以不是每個產品都查得到。資料裡不放廠商的名稱、電話和地址。

**更新資料：** 從上面三頁下載 CSV，執行 `DATE=今天的日期 node tools/reg.mjs 健康食品.csv 進口.csv 國產.csv`（日期寫成 20270102 這樣），再跑 `npm test`。資料不會自動更新。

**種類怎麼挑的：** 看國民營養調查裡長輩常吃什麼、被罰的廣告常賣什麼、登記的產品常有什麼成分。沒有可靠來源的不放。

**新增一種：** 在 `docs/more.js` 照格式加一筆，把代號放進 `GROUPS` 其中一組，再重跑 `tools/reg.mjs`。`npm test` 會檢查有沒有漏寫來源、句子會不會太長。

## 黑色骷髏頭：政府警告過的產品
分成兩種，卡片的說法不一樣。同一個產品兩種都有時，先說比較嚴重的第一種。

| | 產品本身有問題 | 廣告被罰過 |
|---|---|---|
| 卡片標題 | 政府說：不要用 | 廣告被政府罰過 |
| 意思 | 驗出偷摻藥物，或鉛、汞太多 | 廣告誇大，產品不一定有毒 |
| 資料 | `src/alerts.js`，人工抄自政府公告，約 220 個 | `docs/ads.txt`，約 2 萬個名稱 |

### 產品本身有問題
來源是[衛福部](https://www.mohw.gov.tw/)和[中醫藥司焦點新聞](https://dep.mohw.gov.tw/docmap/lp-3190-108-1-20.html)、[香港衞生署新聞公報](https://www.drugoffice.gov.hk/eps/do/tc/consumer/safety_alerts_and_medical_recalls/index.html)、[美國 FDA](https://www.fda.gov/drugs/medication-health-fraud/medication-health-fraud-notifications)。2027/1/2 讀取，**不是全部，也不會自動更新**。

- 名稱要連品牌一起出現才算。「清肺抑火片」不會被標，「長城牌清肺抑火片」才會。
- 太普通、會冤枉別人的名稱沒有放進來，例如「葉黃素軟膠囊」「Vitality」。
- 五年以上的舊公告，標題改成「政府警告過這個產品」，因為現在的產品可能不同。
- 要新增：在 `src/alerts.js` 照格式加一行，再跑 `npm test`。

### 廣告被罰過
主要資料是食藥署的開放資料「[違規食品廣告](https://data.gov.tw/dataset/6949)」和「[違規藥品廣告](https://data.gov.tw/dataset/14196)」（政府資料開放授權條款第 1 版）。官方查詢網站是 https://pmds.fda.gov.tw/illegalad/ 。

- 只用「處分結案」的紀錄。輔導、未違規、沒寫結果的都不用。
- 藥品檔裡「沒有執照的人賣藥」和「沒有登記的進口藥」不用，因為同名的藥可能是正常的。
- 品牌和產品種類都對得上，而且是 5 年內的處罰，才顯示骷髏頭。比較舊或名稱只有一部分像，只會提醒自己比對。年數是 `docs/ads.js` 裡的 `YEARS`。
- 官方說明：紀錄不代表產品違法，內容也可能更正。所以卡片寫的是「罰的是廣告，不代表產品有毒」。
- 不放廠商和負責人的名字。
- 開放資料裡沒有的名稱，從臺北市衛生局每月公告（115 年 1 月和 5 到 11 月）、桃園市衛生局（114 年 12 月、115 年 1 月）和食藥署 111 到 113 年度十大違規廣告補上，放在 `tools/more-ads.tsv`。

**更新資料：** 從上面兩頁下載 CSV，執行 `node tools/ads.mjs 食品.csv 藥品.csv`，再跑 `npm test`。資料不會自動更新。

## 個人模式和群組模式
同一個官方帳號、同一套程式，會自動分辨訊息從哪裡來。

| | 一對一聊天 | 群組 |
|---|---|---|
| 什麼時候回 | 每則都回 | 有人叫「照妖鏡」或「小幫手」，或訊息像保健品廣告、詐騙 |
| 回覆方式 | 完整說明、網頁按鈕、台語語音、「傳給家人」按鈕 | 簡短提醒和一個網頁按鈕，紅燈時加一段台語語音 |

要用群組模式，請在 LINE Developers 的 Messaging API 分頁打開 **Allow bot to join group chats**，再把官方帳號邀進群組。一個群組同時只能有一個官方帳號。

**隱私：** 群組訊息會先在程式裡比對關鍵字。只有像廣告、或有人叫「照妖鏡」或「小幫手」的那一則才會交給 AI，其他訊息不送出、也不保存。機器人加入群組時會自己說明這件事。

## 網頁的語音帶路
`docs/guide.js`。第一次打開網頁，整個畫面是一顆大按鈕，按一下就會念出怎麼用（手機規定要先按一下，網頁才能出聲音）。畫面最下面也一直有一顆按鈕。

- 說「魚油」「打電話」「字大一點」，就會帶到那裡，並自動念解說。常見的同音字也認得，清單在 `SAID`。
- 說「膝蓋痛」這類身體狀況，會先請對方看醫師，不會直接推薦某一種。說「胸口痛」這類緊急狀況，會出現打 119 的按鈕。
- 手機不能用麥克風，或連續兩次聽不懂時，改成一個一個念，聽到想看的就按一下。
- 語音辨識用的是手機或瀏覽器內建的服務，只聽得懂國語，聲音可能會傳到 Google 或 Apple。Firefox 手機版和部分 App 內建的瀏覽器不支援。

## 四格選單
| 左上：網站 | 右上：語音輸入 |
|---|---|
| **左下：查看附近藥局** | **右下：撥打165** |

- 只在手機的一對一聊天出現，這是 LINE 的規定，群組和電腦版看不到。按下面那條「按這裡開關選單」可以收起來。
- 不用手動安裝。打開 `/status` 就會檢查，圖片或按鈕改過會自動換成新的，舊的會刪掉。
- 改圖：改 `tools/menu.html`，用瀏覽器截圖存成 `docs/menu.png`（2500×900，小於 1 MB）。改按鈕：改 `src/menu.js`。

**語音輸入：** 按下去會打開 LINE 自己的錄音鍵（LINE 12.6 以上的手機版）。錄音由 Google 的 AI 直接聽，卡片上會寫「我聽到：…」讓對方確認。一段最長 60 秒。國語比較穩，台語還沒有測過。用 Claude 金鑰或沒有 AI 金鑰時，機器人聽不了錄音，會請對方打字。群組裡的錄音一律不聽。

**查看附近藥局：** 打開 Google 地圖，搜尋手機附近的「健保特約藥局」。位置只有 Google 看得到，不會傳給機器人或網頁。地圖的結果由 Google 決定，不保證每一家都是健保特約。健保署的官方查詢網頁（https://info.nhi.gov.tw/INAE1000/INAE1000S01 ）2027 年 1 月 2 日打不開，所以先不放連結，恢復後可以加回來。看完某一種保健食品的回覆，也會附上這顆按鈕；紅燈和群組提醒不附，免得像在叫人去買。

沒有自己做藥局清單，是因為健保署的開放資料（https://data.gov.tw/dataset/39284 ）沒有經緯度，找得到的座標資料又太舊，可能把人帶去已經關掉的藥局。

## 大字卡片
LINE 裡的文字都用大字卡片（Flex Message）呈現，版面在 `src/card.js`。每張卡片都要在一個手機畫面內看完：主要內文 18px，說明小字 15 到 16px，會跟著使用者在 LINE 設定的字級縮放。AI 寫太長時，程式會少列幾項，按鈕一定留著。改了文字請跑 `npm test`，它會檢查每張卡片的高度。LINE 不收卡片時，會改傳一般文字。打開 `/status` 可以看到卡片格式有沒有通過 LINE 檢查。

卡片裡的字不能長按複製，也不能引用原訊息，所以群組提醒會把原訊息的開頭寫在卡片裡。

## 語言
歡迎訊息是中英文。回覆跟著對方的訊息走：中文回中文，英文或其他語言就用那種語言回答，標題和按鈕用英文。只傳圖片時，改看對方 LINE 的語言設定。台語語音只在中文回覆時附上，說明網頁目前只有中文。

## 用 Google 免費版要知道的事
- Google 可能用送出的內容改進產品，也可能有人工查看，而且要求不要傳送敏感或個人資料。機器人會自動改用符合這一點的隱私說明，並先遮住文字裡的手機、身分證、信箱和長串號碼。**圖片裡的個資沒辦法自動遮，要請使用者自己先遮。**
- 每天有次數上限，實際數字看 https://aistudio.google.com/rate-limit 。程式會先用 Gemini 3.8 Flash，用完或忙線時換 Gemini 3.5 Flash-Lite，再不行才改用關鍵字檢查。群組自動檢查則先用 Flash-Lite。
- Google 條款不允許用來提供醫療建議。機器人只查證廣告說法和提供一般資訊，個人能不能吃、吃多少，一律請對方問醫師或藥師。
- 正式給大眾使用前，建議改用付費方案，內容就不會拿去改進產品。

## 之後要修改
改好的檔案進到 GitHub 的 `main`，Cloudflare 就會自動重新上線。

## 要知道的限制
- 每則訊息獨立判斷，機器人不記得上一句。
- 錄音沒辦法自動遮掉個資，選單的說明會請對方不要說姓名、電話和帳號。
- 群組裡的圖片不會自動檢查，要有人用「回覆」引用那張圖並打「照妖鏡」，或單獨傳給機器人。
- AI 出錯或超過 22 秒時，改用關鍵字檢查並註明。
- Cloudflare 免費方案每天 10 萬次請求，每次 10 毫秒運算時間。很大的圖片可能失敗，請改傳文字。
- 用 Claude 金鑰時，機器人使用 Claude Opus 5.6，Anthropic 會保留資料 30 天。AI 拒答時會自動換另一個 Claude 模型。
- 任何人加好友都會用到你的 AI 額度。建議不要打開自動加值。
- 產品的成分、過敏原、份數和價格抄自 NutrientCompare，是 2026 年 12 月 28 日的資料（華陀旨樂清是 11 月 24 日）。每個產品頁最下面都要保留原始網頁的連結，那是該網站要求的引用方式。該網站的評分沒有抄進來。正式公開前，請寫信到 hello@nutrientcompare.com 取得同意。
- 台語語音由陽明交通大學台語語音合成網站（http://tts001.ivoice.tw:8804/ ）產生，不得大量用於商用，商業需求請洽長問科技。
- 醫療內容還沒有請專業人員審過。

## 給開發者
```bash
npm install
npm test        # 測試
npm run dev     # 在自己的電腦試跑，密鑰放 .dev.vars
npm run voice   # 換過 docs/audio/ 的 MP3 之後執行
```
