import Anthropic from '@anthropic-ai/sdk';
import { Buffer } from 'node:buffer';
import '../docs/more.js';
import '../docs/data.js';
import '../docs/tai.js';
import '../docs/ads.js';
import { alert, LIST } from './alerts.js';
import { answer, greeting, notice, record, spoken } from './card.js';
import { ask as box, match, meds, PRIVATE, samples as mine, typed } from './meds.js';
import { install } from './menu.js';
import { add, admin, check, hit } from './admin.js';
import { ALONE, receive, report, samples as forms, typed as reported } from './report.js';
export { Stats } from './admin.js';
export { Meds } from './meds.js';
export { Reports } from './report.js';

const { SYS, LK, V, ALL, M, basic } = globalThis.DATA;
const TAI = globalThis.TAI ?? {}, ADS = globalThis.ADS, { LEVEL } = globalThis.MED;
// LINE 內建的瀏覽器在部分手機上不能唸國語，所以請 LINE 改用手機的瀏覽器打開
const link = (site, k) => `${site}?openExternalBrowser=1#${k}`;
const SCHEMA_LEVELS = { danger: 1, caution: 1, ok: 1, chat: 1 };
// 固定文字的兩種語言。回覆內容由 AI 用對方的語言寫；中文以外的語言，標題和按鈕用英文
const EN = {
  LV: { danger: "🔴 Red: Don't buy it or send money for now", caution: '🟡 Yellow: Check before you decide', ok: "⚪ No clear warning signs, but that doesn't mean it works" },
  LK: { all: 'All supplements', claims: 'Warning signs in ads', label: 'The official health food mark', ads: 'Penalised ads', help: 'Helplines', pharmacy: 'Find a pharmacy', 'fish-oil': 'Fish oil', lutein: 'Lutein', probiotic: 'Probiotics', 'red-yeast-rice': 'Red yeast rice', glucosamine: 'Glucosamine', calcium: 'Calcium', 'b-complex': 'B vitamins', curcumin: 'Curcumin', coq10: 'CoQ10', collagen: 'Collagen', 'bitter-melon': 'Bitter melon', enzymes: 'Enzymes', ...Object.fromEntries(M.map(c => [c.id, c.en])) },
  why: 'What to watch for', next: 'What to do next', more: 'Read more (in Chinese)', q: x => `"${x}": `,
  basic: '(AI is unavailable right now. This is only a keyword check and may miss things.)',
  share: a => `I got a message about a supplement. The ad checker says: ${EN.LV[a.level].slice(3)}. Could you take a look?`, send: 'Ask family',
  card: { danger: ['Red', "Don't buy it or send money for now"], caution: ['Yellow', 'Check before you decide'], ok: ['No clear warning signs', "But that doesn't mean it works"], chat: ['Supplement Ad Checker'] },
  latin: true, tap: x => `${x} (in Chinese)`, call: 'Call 165', about: x => `About: "${x}"`, heard: x => `I heard: "${x}"`, shop: 'Find a pharmacy',
  record: { title: '☠️ Penalised ad on record', sub: "Don't buy it yet", name: x => `"${x}"`, when: r => `Last penalty: ${r.date.slice(0, 4)}/${r.date.slice(4, 6)}/${r.date.slice(6)}${r.n > 1 ? `, ${r.n} in total` : ''}`, fair: 'The fine was for the ad. Check it is the same product.', more: 'See the records', share: 'The ad checker found a government penalty for an ad of this product. Could you take a look?' },
  // 產品本身被政府警告：比廣告被罰嚴重，所以標題和說法都不同。old：五年以上的舊公告
  alert: { title: r => r.old ? '☠️ Old government warning' : '☠️ Do not use this', sub: r => r.old ? 'Ask a pharmacist first' : 'The product has a problem', name: x => `"${x}"`, when: r => `${r.maybe ? 'May contain' : 'Found'}: ${r.what[1].join(', ')}. ${r.who[1]} ${r.date.slice(0, 4)}/${r.date.slice(4, 6)}/${r.date.slice(6)}`, fair: () => 'Already using it? Ask a doctor or pharmacist how to stop.', more: 'See the official notice', call: 'Call 1919', share: 'The ad checker found a government safety warning about this product. Could you take a look?' },
  reg: { note: r => `On the government register${r.old ? ' (expired)' : ''}${inside(r, 'en') ? `: ${inside(r, 'en')}` : ''}. Being registered does not mean it works.`, text: c => `Its main ingredient: ${EN.LK[c.id]}. Ask a pharmacist whether you need it.`, steps: ['Ask a pharmacist first'] },
  unknown: { text: "I don't know this product, so I can't say if it works.", steps: ['Send a photo of the ingredients label', 'Ask a pharmacist'], like: x => `Similar names on the register: ${x.join(', ')}` },
  near: n => `${n} older or similar-name ad penalties are on record. Check if it is the same product.`,
  meds: {
    title: { no: '💊 Do not take together', gap: '💊 Take at different times', ask: '💊 Ask a pharmacist first' }, sub: m => `You take ${m.mineEn.join(', ')}`,
    row: h => `${h.maybe ? 'If it contains ' : ''}${EN.LK[h.id]}: ${{ no: 'do not combine', gap: 'keep hours apart', ask: 'ask first' }[h.level]}`, text: () => '', more: x => x.length ? `Plus ${x.length} more. Ask a pharmacist.` : '',
    keep: 'Keep taking your medicine. Do not stop it yourself.', line: m => `You take ${m.mineEn.join(', ')}. ${EN.LK[m.hits[0].id]}: ${{ no: 'do not combine', gap: 'keep hours apart', ask: 'ask a pharmacist first' }[m.hits[0].level]}.`,
    say: { lost: 'I could not open your medicine list this time. Ask a pharmacist.', blind: 'I cannot compare this with your medicines. Ask a pharmacist.', none: 'Nothing found against your saved medicines. That does not mean it is safe. Ask a pharmacist.', other: 'You take other medicines. Ask a pharmacist first.' },
  },
};
const ZH = {
  LV: { danger: '🔴 紅燈：' + V.danger, caution: '🟡 黃燈：' + V.caution, ok: '⚪ ' + V.ok }, LK,
  why: '要注意的地方', next: '現在可以這樣做', more: '點網址看更多', q: x => `「${x}」：`,
  basic: '（AI 現在無法使用，這是關鍵字初步檢查，可能漏看。）',
  share: a => `我收到一則保健食品訊息，照妖鏡說：${V[a.level]}。可以幫我看看嗎？`, send: '傳給家人',
  card: { danger: ['紅燈', V.danger], caution: ['黃燈', V.caution], ok: ['沒有明顯警訊', '但不代表有效'], chat: ['保健食品照妖鏡'] },
  tap: x => '看更多：' + x.split('：')[0], call: '打 165', about: x => `關於：「${x}」`, heard: x => `我聽到：「${x}」`, shop: '查看附近藥局',
  record: { title: '☠️ 廣告被政府罰過', sub: '先不要買，查清楚再說', name: x => `「${x}」`, when: r => `最近一次：${ADS.when(r.date)}，${r.who}${r.n > 1 ? `。一共 ${r.n} 筆` : ''}`, fair: '罰的是廣告，不代表產品有毒。請比對是不是同一個產品。', more: '看政府的處罰紀錄', share: '照妖鏡查到，這個產品的廣告被政府罰過。可以幫我看看嗎？' },
  alert: { title: r => r.old ? '☠️ 政府警告過這個產品' : '☠️ 政府說：不要用', sub: r => r.old ? '公告比較久了，先去問藥師' : '產品本身有問題，不只是廣告', name: x => `「${x}」`, when: r => `${r.maybe ? '可能含有' : '驗出'}：${r.what[0].join('、')}。${ADS.when(r.date)}，${r.who[0]}公布`, fair: () => '已經在用的人，帶著包裝去問醫師或藥師怎麼停。', more: '看政府的公告', call: '打 1919', share: '照妖鏡查到，政府警告過這個產品，產品本身有問題。可以幫我看看嗎？' },
  // 產品登記：ids 是網頁上有說明的成分，more 是其他成分
  reg: { note: r => `政府登記的「${[...r.name].slice(0, 20).join('')}」${r.old ? '（登記已過期）' : ''}${inside(r, 'n') ? `，主要成分：${inside(r, 'n')}` : ''}。${r.src === 'h' && r.claim ? `核准的功效：${r.claim}。` : ''}有登記不代表有效。`, text: c => `主要成分是${c.n}。${c.one}`, steps: ['有在吃藥，先問藥師'] },
  unknown: { text: '我不認識這個產品，不能說它有沒有用。', steps: ['拍包裝背面的成分，傳給我', '拿去藥局問藥師'], like: x => `名稱很像的登記產品：${x.join('、')}。請告訴我完整的名稱。` },
  near: n => `另外，名稱很像或比較久以前的處罰紀錄，有 ${n} 筆。請比對是不是同一個。`,
  // 「我在吃的藥」的提醒：結論和說明都來自 docs/meds.js
  meds: {
    title: { no: '💊 ' + LEVEL.no, gap: '💊 ' + LEVEL.gap, ask: '💊 先問藥師' }, sub: m => `您在吃${m.mine.join('、')}`,
    row: h => `${h.maybe ? '如果有' : ''}${h.name}：${LEVEL[h.level]}`, text: h => h.text, more: x => x.length ? `還有${x.slice(0, 4).map(h => h.name).join('、')}，也要先問藥師。` : '',
    keep: '藥照常吃，不要自己停。', line: m => `您在吃${m.mine.join('、')}。${m.hits[0].name}${LEVEL[m.hits[0].level]}，藥照常吃。`,
    say: {
      hint: '有在吃藥嗎？按選單的「我在吃的藥」，我幫您對照。',
      lost: '現在打不開您記的藥，這次沒有對照。先問藥師。',
      blind: '不知道裡面有什麼，沒辦法對照您在吃的藥。先問藥師。',
      none: '沒有查到和您在吃的藥有關的提醒，不代表可以一起吃，先問藥師。',
      other: '您還有吃別的藥，買之前先問藥師。',
    },
  },
};
const inside = (r, k) => [...r.ids.map(id => ALL.find(c => c.id === id)?.[k] ?? (k === 'en' ? EN.LK[id] : '')), ...(k === 'n' ? r.more : [])].filter(Boolean).slice(0, 4).join(k === 'n' ? '、' : ', ') + (r.etc || r.ids.length + r.more.length > 4 ? (k === 'n' ? '等' : ' and more') : '');
const words = a => a.lang && a.lang !== 'zh' ? EN : ZH;

const list = items => ({ type: 'array', items });
const str = { type: 'string' };
const obj = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const SCHEMA = obj({
  level: { type: 'string', enum: ['danger', 'caution', 'ok', 'chat'] },
  text: str,
  reasons: list(obj({ quote: str, why: str })),
  steps: list(str),
  links: list(str), // 代號太多，不列在格式裡；不認得的代號 pages() 會丟掉
  products: list(str),
  unknown: { type: 'boolean' },
  lang: { type: 'string', enum: ['zh', 'en', 'other'] },
});
// 語音要先寫下聽到的話，讓長輩確認有沒有聽錯
const HEARD = obj({ heard: str, ...SCHEMA.properties });
// 用哪一家 AI：有 Claude 金鑰就用 Claude，沒有才用 Google。兩個都沒有時只做關鍵字檢查
const ai = env => env.ANTHROPIC_API_KEY ? 'claude' : env.GEMINI_API_KEY ? 'gemini' : '';
// 隱私說明要和實際使用的服務一致。Google 免費版會用內容改進產品，也可能有人工查看
const WHERE = {
  claude: ['內容會交給 AI（Claude）判斷，AI 公司最多保留 30 天。', 'An AI (Claude) checks what you send. Its provider may keep it for up to 30 days.'],
  gemini: ['內容會交給 Google 的 AI 判斷，可能被用來改進服務，也可能有人查看。', "Google's AI checks what you send. It may be used to improve their services and may be seen by reviewers."],
  '': ['目前只比對關鍵字，內容不會交給 AI。', 'For now your message is only checked against keywords. It is not sent to an AI.'],
};
const ears = env => ai(env) === 'gemini'; // 只有 Google 的 AI 能直接聽錄音
// 每張卡片要在一個手機畫面內看完，改文字時請跑 npm test 檢查高度
const hello = env => [`🔍 保健食品照妖鏡

您好！看到保健食品廣告，別急著買。${ears(env) ? '傳文字、截圖或語音' : '傳文字或截圖'}，我幫您看有沒有誇大或詐騙。

🔴 紅燈：先不要買
🟡 黃燈：先查清楚
⚪ 沒警訊，也不代表有效

請先遮住姓名、電話和帳號。${WHERE[ai(env)][0]}

有吃藥，請按「我在吃的藥」。我不能代替醫師或藥師。懷疑被騙，請撥 165。`, `🔍 Supplement Ad Checker

Hi! Seen a supplement ad? Don't buy it yet. ${ears(env) ? 'Send me text, a picture or your voice.' : 'Send me the text or a screenshot.'}

🔴 Red: Don't buy it for now
🟡 Yellow: Check first
⚪ No warning: may not work

Hide names, phone and account numbers. ${WHERE[ai(env)][1]}

I can't replace a doctor or pharmacist. Scammed? Call 165.`];
const HINT = ['往左滑 Swipe left for English', '往右滑看中文'];
const CANT = env => ears(env)
  ? '🔍 保健食品照妖鏡\n\n我看得懂文字和圖片，也聽得懂語音。貼圖、影片和檔案我看不懂。\n\nI understand text, pictures and voice messages, but not stickers, videos or files.'
  : '🔍 保健食品照妖鏡\n\n我只看得懂文字和圖片。請把訊息文字複製給我，或傳截圖。\n\nI can only read text and pictures. Please paste the text or send a screenshot.';
// 選單「語音輸入」：手機會打開 LINE 的錄音鍵，同時出現這張說明
const MAX = 60; // 一段語音最多幾秒
const SPEAK = env => ears(env)
  ? `🎤 請說給我聽\n\n按住麥克風說話，說完放開，就會傳給我。\n\n例如：「廣告說苦瓜可以治糖尿病，是真的嗎？」\n\n沒看到麥克風，請按打字框旁邊的麥克風。國語比較清楚，台語可以試試看。\n\n請不要說姓名、電話和帳號。${WHERE.gemini[0]}`
  : '🎤 現在還聽不懂錄音\n\n請打字給我。不想打字，可以按鍵盤上的麥克風，用說的，手機會變成文字。';
const LONG = '🎤 這段錄音太長了\n\n請一次說一分鐘以內，講重點就好。也可以打字，或傳截圖給我。';
// 選單「查看附近藥局」：地圖由 Google 提供，位置只有地圖看得到，不會傳給機器人
const MAP = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}&openExternalBrowser=1`;
const SHOP = {
  zh: [`📍 想買，先去藥局問藥師

出門前先打電話，問有沒有賣。

・帶著藥袋，問能不能一起吃
・不要匯款給不認識的人
・有賣，不代表一定有效

地圖會用您的位置，我們看不到。`, [['用地圖找附近藥局', MAP('健保特約藥局'), 'green']]],
  en: [`📍 Ask a pharmacist first

Call first to check they sell it.

・Bring your medicine list
・Never send strangers money
・It may still not work

The map uses your location. We can't see it.`, [['Open the map', MAP('pharmacy'), 'green']]],
};
const join = env => `🔍 保健食品照妖鏡

大家好！看到像誇大廣告或詐騙的訊息，我會提醒大家。平常聊天，我不插話。

想問我，請打「照妖鏡」加上問題。圖片請點我的頭像，單獨傳給我。

群組訊息會先由程式比對關鍵字。${ai(env) ? '像廣告、或叫我的那一則，' : ''}${WHERE[ai(env)][0]}我們不保存聊天內容，也不會說出誰在吃什麼藥。叫我時，也請不要寫個人資料。

不需要我時，把我移出群組就好。這是學生專題，不能代替醫師或藥師。`;
const CALL = /小幫手|照妖鏡/; // 兩個叫法都可以
const CALLED = '🔍 保健食品照妖鏡\n\n我在。請在「照妖鏡」後面打您想問的事，或把廣告文字貼在後面。圖片請點我的頭像，單獨傳給我看。';

// 群組訊息先在這裡過濾。像廣告或詐騙的才交給 AI，家人平常聊天不會送出去
const PRODUCT = /保健|健康食品|營養(品|補充)|膠囊|益生菌|乳酸菌|葉黃素|魚油|紅麴|納豆|葡萄糖胺|軟骨素|鈣片|B\s*群|維他命|維生素|薑黃|Q\s*10|輔酵素|膠原|苦瓜胜肽|酵素|靈芝|人[參蔘]|[紅高]麗?[參蔘]|樟芝|褐藻|藻褐|蜂膠|蜂王[乳漿]|瑪卡|蔓越莓|龜鹿|鹿茸|燕窩|雞精|蜆精|銀杏|褪黑激素|芝麻素|芝麻明|玻尿酸|藤黃果|白腎豆|[水奶乳]飛?薊|NMN|諾麗|蟲草|冬蟲夏草|[穀榖]胱甘[肽太]|山桑子|蝦紅素|紅景天|乳鐵蛋白|兒茶素|南瓜籽|葡萄籽|螺旋藻|綠藻|青汁|神藥|藥布|貼布/i;
const SELL = /\d[\d,]*\s*元|NT|\$\s*\d|特價|優惠|團購|買.{0,2}送|免運|訂購|下單|貨到付款|名額|限時|試用|見證|(加|私).{0,3}(LINE|賴)|私訊|轉發|分享出去|最怕|救星|醫[生師].{0,4}(不敢|不說|不會告訴)|https?:\/\//i;
const SCAM = /中獎|領獎|飆股|穩賺|保證獲利|解除分期|帳戶.{0,4}(凍結|異常|監管)|(匯款|轉帳|匯錢).{0,20}(名額|訂金|保證金|領取|解凍)|(給|傳|提供|告訴).{0,8}(驗證碼|提款卡|密碼)/;
// 單純說「轉帳 200 元給你」不算，家人常這樣講
const suspicious = t => t.length >= 12 && (SCAM.test(t) || (PRODUCT.test(t) && SELL.test(t)) || (basic(t.replace(/匯款|匯錢|轉帳|ATM/gi, '')).level !== 'ok' && (PRODUCT.test(t) || SELL.test(t))));

const KEYS = ['LINE_CHANNEL_SECRET', 'LINE_CHANNEL_ACCESS_TOKEN', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY', 'ADMIN_USER', 'ADMIN_PASSWORD'];
// seen：這次發生了什麼，處理完一起計數（只記次數，見 src/admin.js）
const setup = (env, origin) => {
  env = { ...env, SITE: env.SITE_URL || origin + '/', seen: [] }; // 網頁和機器人放在同一個網址
  for (const k of KEYS) env[k] = (env[k] ?? '').trim(); // 貼金鑰時常多帶到空白或換行
  return env;
};

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    env = setup(env, url.origin);
    if (/^\/admin(\/|$)/.test(url.pathname)) return admin(req, env, ctx, () => health(env));
    if (req.method === 'GET') {
      if (url.pathname === '/line') return addFriend(env);
      if (url.pathname === '/status') return status(env);
      return Response.redirect(url.origin + '/', 302);
    }
    if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
    const raw = await req.text();
    if (url.pathname === '/hit') return hit(raw, req, ctx); // 網頁瀏覽次數
    if (url.pathname === '/report') return receive(raw, req, env, ctx, hideId, keys => ctx.waitUntil(Promise.resolve(add(ctx, keys)))); // 網站的「聯絡我們」
    if (url.pathname === '/ads') { // 網頁上的「查違規廣告」。?ask 是有人自己搜尋，產品頁的自動比對不算
      const r = await lookup(raw, env);
      if (url.search === '?ask' && r.ok) { const x = await r.clone().json(); ctx.waitUntil(Promise.resolve(add(ctx, [x.alert || x.same.length ? 'ads:hit' : 'ads:none']))); }
      return r;
    }
    if (!await signed(raw, req.headers.get('x-line-signature'), env.LINE_CHANNEL_SECRET)) return new Response('bad signature', { status: 401 });
    // 先回 200 給 LINE，再處理訊息；Cloudflare 最多再給 30 秒
    for (const e of JSON.parse(raw).events ?? []) {
      const mine = { ...env, seen: [] };
      ctx.waitUntil(handle(e, mine, ctx).catch(x => { mine.seen.push('send:fail'); console.error('event failed', x?.message); }).then(() => add(ctx, mine.seen)));
    }
    return new Response('ok');
  },
  // 每 30 分鐘自動檢查一次（時間設在 wrangler.toml），結果顯示在 /admin
  async scheduled(event, env, ctx) { env = setup(env, 'https://site.internal'); await check(ctx, () => health(env)); },
};

const ask = (env, path) => fetch('https://api.line.me/v2/bot/' + path, { headers: { authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}` } }).then(r => r.ok ? r.json() : null).catch(() => null);
const page = (title, body) => new Response(`<!DOCTYPE html><html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>body{font:20px/1.7 system-ui,sans-serif;max-width:40em;margin:0 auto;padding:24px;color:#2b2118;background:#fff}h1{font-size:32px}li{margin:14px 0}a{color:#1f5c3a}</style><h1>${title}</h1>${body}</html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
const safe = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// 網頁上「傳給小幫手看」按鈕：自動帶到這個官方帳號的加好友頁
async function addFriend(env) {
  const me = env.LINE_CHANNEL_ACCESS_TOKEN && await ask(env, 'info');
  return me?.basicId ? Response.redirect('https://line.me/R/ti/p/' + encodeURIComponent(me.basicId), 302) : page('LINE 小幫手還沒開放', '<p>請過一陣子再試。急著確認是不是詐騙，請撥 165。</p><p><a href="/">回到白話站</a></p>');
}

// 政府處罰過的廣告（docs/ads.txt，由 tools/ads.mjs 從食藥署開放資料整理）。讀一次就留著用
let ads;
async function records(env) {
  try {
    if (ads?.env !== env.ASSETS) { const r = await env.ASSETS?.fetch(new URL('ads.txt', env.SITE)); ads = { env: env.ASSETS, db: r?.ok ? ADS.load(await r.text()) : null }; }
  } catch (x) { ads = null; console.error('ads failed', x?.message); }
  return ads?.db ?? null;
}
// 政府的產品登記（docs/reg.txt，由 tools/reg.mjs 整理）：用產品名稱查登記了什麼成分
let regs;
async function registry(env) {
  await records(env); // 先讀常見字，兩邊用同一套規則拆名稱
  try {
    if (regs?.env !== env.ASSETS) { const r = await env.ASSETS?.fetch(new URL('reg.txt', env.SITE)); regs = { env: env.ASSETS, db: r?.ok ? ADS.loadReg(await r.text()) : null }; }
  } catch (x) { regs = null; console.error('registry failed', x?.message); }
  return regs?.db ?? null;
}
async function lookup(q, env) {
  const db = await records(env), bad = warned(q.slice(0, 80)), reg = ADS.findReg(await registry(env), q.slice(0, 80));
  if (!db && !bad && !reg.same) return Response.json({ error: true }, { status: 503 });
  const { same, near, own } = ADS.find(db, q.slice(0, 80));
  return Response.json({ until: db?.until, vague: !bad && !reg.same && !own.length, alert: bad, reg: reg.same, like: reg.near.map(x => x.name), same: same.slice(0, 20), near: near.slice(0, 20) });
}
// 產品本身被政府警告（src/alerts.js）。超過五年的舊公告，說法會緩和一點
const warned = (...texts) => { const r = alert(...texts); return r && { ...r, old: +r.date < (new Date().getFullYear() - 5) * 10000 + 101 + new Date().getMonth() * 100 }; };
// 名稱對得上才用骷髏頭；只有一部分像，就加一句提醒。查不到不會說「沒問題」
async function checked(a, text, env) {
  const said = (Array.isArray(a.products) ? a.products : []).filter(x => typeof x === 'string').slice(0, 5);
  const bad = warned(text, a.heard, ...said); // 產品本身有問題最嚴重，先查
  if (bad) return { ...a, alert: bad };
  const db = await records(env);
  if (!db) return a;
  let near = 0;
  for (const name of new Set([...said, ...ADS.names(text)])) {
    const x = ADS.find(db, name, !said.includes(name));
    if (x.same.length) { const r = x.same[0]; return { ...a, record: { ...r, n: x.same.reduce((n, y) => n + y.n, 0), q: name.slice(0, 40) } }; }
    if (said.includes(name)) near = Math.max(near, x.near.length);
  }
  return near ? { ...a, near } : a;
}

// 說清楚產品是什麼：先查政府登記的成分；查不到、AI 也看不出來，就直接說不認識，並告訴長輩下一步
async function explain(a, text, env) {
  if (a.alert || a.record || a.level === 'danger' && !a.unknown) return a;
  const said = (Array.isArray(a.products) ? a.products : []).filter(x => typeof x === 'string').slice(0, 5), db = await registry(env), w = words(a);
  let reg = null, like = [];
  for (const name of new Set([...said, ...(said.length ? [] : ADS.names(text))])) { const x = ADS.findReg(db, name); if (x.same) { reg = x.same; break; } if (!like.length) like = x.near.map(r => r.name); }
  if (reg && (reg.ids.length || reg.more.length || reg.claim)) {
    const main = reg.ids.map(k => ALL.find(c => c.id === k)).filter(Boolean), links = [...main.slice(0, 1).map(c => c.id), ...(a.links ?? [])];
    return { ...a, reg, links: a.level === 'danger' ? a.links : links, ...(a.unknown && a.level !== 'danger' && main.length ? { text: w.reg.text(main[0]), steps: w.reg.steps } : {}) };
  }
  if (!a.unknown || a.level === 'danger') return a;
  return { ...a, text: w.unknown.text, steps: w.unknown.steps, like: like.slice(0, 3), links: ['ads', ...(a.links ?? [])] };
}

// 後台用的健康檢查：每一項只回答正不正常。AI 只確認金鑰和連線，不會用掉判讀額度
async function health(env) {
  const good = (u, headers) => fetch(u, { headers, signal: AbortSignal.timeout(10000) }).then(r => r.ok).catch(() => false), who = ai(env), token = env.LINE_CHANNEL_ACCESS_TOKEN;
  const [page, me, hook, brain, db] = await Promise.all([
    env.ASSETS?.fetch(env.SITE).then(r => r.ok).catch(() => false),
    token && ask(env, 'info'), token && ask(env, 'channel/webhook/endpoint'),
    who === 'claude' ? good('https://api.anthropic.com/v1/models/claude-opus-5-6', { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }) : who === 'gemini' && good(GEMINI + MODELS[0], { 'x-goog-api-key': env.GEMINI_API_KEY }),
    records(env),
  ]);
  return { page: !!page, line: !!me, hook: !!(env.LINE_CHANNEL_SECRET && hook?.active && hook.endpoint?.endsWith('/webhook')), ai: !!brain, ads: !!db };
}

// 設定檢查頁：只說有沒有設好，不會顯示任何金鑰
async function status(env) {
  const token = env.LINE_CHANNEL_ACCESS_TOKEN, who = ai(env), name = who === 'claude' ? 'ANTHROPIC_API_KEY' : 'GEMINI_API_KEY';
  const [me, hook, code] = await Promise.all([
    token && ask(env, 'info'), token && ask(env, 'channel/webhook/endpoint'),
    who === 'claude' ? fetch('https://api.anthropic.com/v1/models/claude-opus-5-6', { headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' } }).then(r => r.status).catch(() => 0)
      : who === 'gemini' ? fetch(GEMINI + MODELS[0], { headers: { 'x-goog-api-key': env.GEMINI_API_KEY } }).then(async r => r.ok ? 200 : /location/i.test(await r.text()) ? 'location' : r.status).catch(() => 0) : '',
  ]);
  // 請 LINE 檢查每一種卡片的格式（只檢查，不會傳給任何人）
  const why = '食品不能說可以治病', ad = { reasons: [{ quote: '兩週根治', why }, { quote: '今天匯款', why }], steps: ['先不要付錢', '問家人'], links: ['lutein', 'claims'] };
  const samples = me ? [greeting(hello(env), HINT), notice(join(env)), ...['danger', 'caution', 'ok', 'chat'].map(level => { const a = { ...ad, level, text: why }; return card(a, env.SITE, { share: family(a, env.SITE) }); }), card({ ...ad, level: 'danger', text: why, lang: 'en' }, env.SITE, { short: true, about: why }), card({ ...ad, level: 'chat', text: why, record: { name: '測試', date: '20260101', who: '測試', n: 1, q: '測試' } }, env.SITE, { share: env.SITE }), card({ ...ad, level: 'chat', text: why, alert: { ...warned(LIST[0].name) } }, env.SITE, { share: env.SITE }),
    ...mine(env.SITE), card({ ...ad, level: 'chat', text: why, links: ['curcumin'], meds: match({}, { ids: ['blood'] }, '薑黃') }, env.SITE), ...forms(env.SITE)] : [];
  const fine = (await Promise.all([0, 5, 10, 15].map(i => samples.slice(i, i + 5)).map(messages => messages.length ? line(env, 'message/validate/reply', { messages }).then(async r => r.ok || void console.error('card refused', await r.text())).catch(() => false) : true))).every(Boolean);
  const want = env.SITE + 'webhook', ready = me && hook?.active && hook.endpoint === want;
  const reg = await registry(env);
  const menu = ready && await install(env, ask, line); // 只有 LINE 真的接到這個網址時才裝選單，預覽版不會動到
  const db = await records(env);
  const li = (ok, t) => `<li>${ok ? '✅' : '❌'} ${t}</li>`;
  return page('機器人設定檢查', '<ul>'
    + li(env.LINE_CHANNEL_SECRET, env.LINE_CHANNEL_SECRET ? 'LINE_CHANNEL_SECRET 已經填了。對不對，要在 LINE 按 Verify 才知道。' : '還沒填 LINE_CHANNEL_SECRET。')
    + li(me, me ? `LINE_CHANNEL_ACCESS_TOKEN 可以用，帳號是「${safe(me.displayName)}」。` : token ? 'LINE_CHANNEL_ACCESS_TOKEN 不能用，請重新複製一次。' : '還沒填 LINE_CHANNEL_ACCESS_TOKEN。')
    + li(hook?.active && hook.endpoint === want, hook?.endpoint === want ? (hook.active ? 'Webhook 已經接好。' : 'Webhook 網址對了，但是 Use webhook 還沒打開。') : `請把 LINE 的 Webhook URL 填成 ${safe(want)}`)
    + li(code === 200, !who ? '還沒填 AI 金鑰，GEMINI_API_KEY（Google，有免費額度）或 ANTHROPIC_API_KEY（Claude，要付費）擇一。機器人仍會回覆，但只做關鍵字檢查。'
      : code === 200 ? `${name} 可以用。${who === 'claude' ? '帳戶還要有餘額，AI 才會回答。' : '免費額度每天有上限，用完會改用關鍵字檢查。'}`
      : code === 'location' ? 'Google 說目前的伺服器位置不能使用。金鑰可能沒問題，請過幾分鐘再打開這一頁。'
      : `${name} 不能用（代碼 ${code}），請重新複製一次。`)
    + li(db, db ? `違規廣告資料讀得到，整理到${ADS.when(db.until)}。另外有 ${LIST.length} 個政府警告過的產品。${reg ? `政府登記的產品有 ${reg.total.toLocaleString()} 個，可以用名稱查成分。` : '產品登記資料讀不到，暫時不能用名稱查成分。'}` : '違規廣告資料讀不到，骷髏頭暫時不會出現。')
    + (me ? li(fine, fine ? '大字卡片的格式通過 LINE 檢查。' : '大字卡片的格式沒有通過 LINE 檢查，會改傳一般文字。') : '')
    + (ready ? li(!menu, menu ? `選單還沒裝好：${safe(menu)}。請過幾分鐘再打開這一頁。` : '選單已經裝好，手機的一對一聊天看得到。') : '')
    + '</ul>');
}

async function signed(raw, sig, secret) {
  if (!sig || !secret) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('HMAC', k, Buffer.from(sig, 'base64'), new TextEncoder().encode(raw));
}

const line = (env, path, body) => fetch('https://api.line.me/v2/bot/' + path, {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}` },
  body: JSON.stringify(body),
});

async function handle(e, env, ctx) {
  if (e.type === 'unfollow' && e.source?.userId) return void await box(ctx, env, e.source.userId, 'wipe'); // 封鎖或刪除好友時，一起刪掉記的藥
  if (!e.replyToken || e.deliveryContext?.isRedelivery) return;
  if (e.source?.type === 'group' || e.source?.type === 'room') return group(e, env);
  if (e.source?.type !== 'user') return;
  const m = e.message;
  if (e.type === 'follow') env.seen.push('line:follow');
  if (e.type === 'follow') return reply(e, env, [greeting(hello(env), HINT)], hello(env).join('\n\n——————————\n\n'));
  const user = e.source.userId, show = async data => { const c = await meds(data, ctx, env, user); if (c) await reply(e, env, [c], spoken(c)); };
  const note = async (data, said) => { const c = await report(data, said, ctx, env, user); if (c) await reply(e, env, [c], spoken(c)); };
  if (e.type === 'postback') return /^meds(:|$)/.test(e.postback?.data) ? show(e.postback.data) : /^report(:|$)/.test(e.postback?.data) ? note(e.postback.data) : pressed(e, env);
  if (e.type !== 'message') return;
  const say = t => reply(e, env, [notice(t)], t);
  if (!['text', 'image'].includes(m.type) && !(m.type === 'audio' && ears(env))) return say(CANT(env));
  if (m.type === 'audio' && m.duration > MAX * 1000) return say(LONG);
  const ours = m.type === 'text' && typed(m.text);
  if (ours) return show(ours);
  const said = m.type === 'text' && reported(m.text); // 回報問題：存起來給小組看，不交給 AI
  if (said) return note('', { ...said, ...(said.text && { text: hide(said.text) }) });
  env.seen.push('line:' + m.type);
  await line(env, 'chat/loading/start', { chatId: user, loadingSeconds: 30 }).catch(() => {});
  const list = box(ctx, env, user); // 這個人記的藥。只在這裡和判讀結果對照，不會交給 AI
  let a = await explain(await checked(await judge({ ...m, userId: user }, env), m.text ?? '', env), m.text ?? '', env);
  env.seen.push(lamp(a));
  const found = match(a, await list, m.text ?? '');
  if (found) a = { ...a, [found.hits ? 'meds' : 'aside']: found };
  if (found?.hits) env.seen.push('meds:hit');
  await reply(e, env, [card(a, env.SITE, { share: family(a, env.SITE), shop: shop(a), heard: a.heard }), ...voice(a, env.SITE)], format(a, env.SITE));
}

const lamp = a => 'level:' + (a.alert ? 'alert' : a.record ? 'skull' : Object.hasOwn(SCHEMA_LEVELS, a.level) ? a.level : 'chat');

// 選單和卡片上的按鈕
function pressed(e, env) {
  const d = e.postback?.data;
  if (d === 'voice') return reply(e, env, [notice(SPEAK(env))], SPEAK(env));
  const [text, buttons] = { pharmacy: SHOP.zh, 'pharmacy-en': SHOP.en }[d] ?? [];
  if (text) return reply(e, env, [notice(text, buttons)], text + '\n\n' + buttons.map(([label, uri]) => label + '\n' + uri).join('\n\n'));
}

// 看完某一種保健食品，或問去哪裡買，就附上藥局按鈕。紅燈不附，免得像在叫人去買
const shop = a => {
  if (a.level === 'danger' || !(a.links ?? []).some(k => k === 'pharmacy' || ALL.some(c => c.id === k))) return;
  const label = words(a).shop;
  return { type: 'postback', label, displayText: label, data: words(a) === EN ? 'pharmacy-en' : 'pharmacy' };
};

// 文字都放進大字卡片。萬一 LINE 不收這張卡片，改傳一般文字，至少要有回答
// 卡片下面的小字：吃的藥（最重要，放最前面）、登記的成分、名稱很像的產品、名稱很像的處罰紀錄
const notes = a => { const w = words(a); return [a.aside && w.meds.say[a.aside.say], a.reg && w.reg.note(a.reg), a.like?.length && w.unknown.like(a.like), a.near && w.near(a.near)].filter(Boolean).join('\n'); };
const pages = a => [...new Set(a.links ?? [])].filter(k => Object.hasOwn(LK, k));
const card = (a, site, more) => a.alert ? record(a, words(a), { url: a.alert.url, ...more }) : a.record ? record(a, words(a), { url: link(site, 'ads=' + encodeURIComponent(a.record.q)), ...more }) : answer(a, words(a), { near: notes(a), links: pages(a).filter(k => k !== 'pharmacy' || !(more?.shop || a.level === 'danger')).map(k => ({ label: words(a).tap(words(a).LK[k]), uri: link(site, k) })), ...more });
async function reply(e, env, messages, plain) {
  const send = m => line(env, 'message/reply', { replyToken: e.replyToken, messages: m });
  let r = await send(messages);
  if (r.status === 400) {
    console.error('LINE refused the card', await r.text());
    r = await send([{ type: 'text', text: plain.slice(0, 4900) }]);
  }
  if (!r.ok) { env.seen.push('send:fail'); console.error('LINE reply failed', r.status, await r.text()); }
}

// 群組模式：有人叫「照妖鏡」才回答；沒人叫時，只在紅燈或黃燈時提醒，其他一律安靜
async function group(e, env) {
  if (e.type === 'join') return reply(e, env, [notice(join(env))], join(env));
  const m = e.message;
  if (e.type !== 'message' || m.type !== 'text') return;
  const me = (m.mention?.mentionees ?? []).filter(x => x.isSelf).sort((a, b) => b.index - a.index);
  const called = me.length > 0 || CALL.test(m.text);
  if (!called && !suspicious(m.text)) return;
  let text = m.text;
  for (const x of me) text = text.slice(0, x.index) + text.slice(x.index + x.length);
  if (called) text = text.replace(/[@＠]?(保健食品)?(小幫手|照妖鏡)[\s，,、:：!！]*/g, ' ').trim();
  if (called && typed(text)) return reply(e, env, [PRIVATE], spoken(PRIVATE)); // 在群組裡不說誰在吃什麼藥
  if (called && reported(text)) return reply(e, env, [ALONE], spoken(ALONE)); // 群組裡說的話不存
  if (called && !text && !m.quotedMessageId) return reply(e, env, [notice(CALLED)], CALLED);
  let a = await checked(await judge({ ...m, text }, env, called ? 'called' : 'watch'), text, env);
  if (!called && !a.record && !a.alert && a.level !== 'danger' && !(a.level === 'caution' && !a.basic)) return; // AI 無法使用時，只有很明顯的才提醒
  env.seen.push('line:group', lamp(a));
  a = await explain(a, text, env);
  const clip = called || a.record || a.alert || a.level === 'danger' ? voice(a, env.SITE) : [];
  // 卡片不能引用原訊息，所以把原訊息的開頭寫在卡片裡
  await reply(e, env, [card(a, env.SITE, { short: true, about: hide(text).replace(/\s+/g, ' ') }), ...clip], format(a, env.SITE, true));
}

// 台語錄音：紅黃燈先念提醒；只是提問時，念相關那一類的說明
function voice(a, site) {
  if (words(a) === EN) return []; // 語音只有台語
  const id = (a.record || a.alert) && a.level !== 'danger' ? 'caution' : TAI[a.level] ? a.level : (a.links ?? []).find(k => TAI[k]);
  return id ? [{ type: 'audio', originalContentUrl: new URL(`audio/${id}.mp3`, site).href, duration: TAI[id] }] : [];
}

// 有疑慮時，一鍵傳給家人（由長輩自己按下才會送出）
function family(a, site) {
  return a.alert || a.record || a.level === 'danger' || a.level === 'caution' ? 'https://line.me/R/share?text=' + encodeURIComponent(a.alert ? `${words(a).alert.share}\n${a.alert.name}\n${a.alert.url}` : a.record ? `${words(a).record.share}\n${link(site, 'ads=' + encodeURIComponent(a.record.q))}` : `${words(a).share(a)}\n${link(site, 'claims')}`) : '';
}

const image = (id, env) => fetch(`https://api-data.line.me/v2/bot/message/${id}/content`, { headers: { authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}` } });
const picture = async r => ({ type: 'image', source: { type: 'base64', media_type: (r.headers.get('content-type') || 'image/jpeg').split(';')[0], data: Buffer.from(await r.arrayBuffer()).toString('base64') } });

// 錄音有時要等 LINE 處理一下（202）。LINE 的錄音是 m4a
async function sound(id, env) {
  let r = await image(id, env);
  for (let i = 0; i < 3 && r.status === 202; i++) { await new Promise(ok => setTimeout(ok, 1000)); r = await image(id, env); }
  if (r.status !== 200) throw new Error('audio ' + r.status);
  const t = (r.headers.get('content-type') ?? '').split(';')[0];
  return { type: 'audio', source: { media_type: /^audio\/(mpeg|mp3|wav|ogg|flac)$/.test(t) ? t : 'audio/m4a', data: Buffer.from(await r.arrayBuffer()).toString('base64') } };
}

async function claude(content, env) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 0, timeout: 22000 });
  const r = await client.beta.messages.create({
    model: 'claude-opus-5-6', max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    system: SYS, messages: [{ role: 'user', content }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
  });
  if (r.stop_reason !== 'end_turn') throw new Error('stop ' + r.stop_reason);
  return JSON.parse(r.content.filter(b => b.type === 'text').map(b => b.text).join(''));
}

// Google 免費版：每個模型各有每日上限，第一個用完或忙線就換下一個
// 群組自動檢查的量比較大，先用額度較多的 Flash-Lite，把 Flash 留給真的有人問的時候
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
async function gemini(content, env, mode) {
  if (!env.GEMINI_API_KEY) throw new Error('no AI key');
  const parts = content.map(c => c.source ? { inlineData: { mimeType: c.source.media_type, data: c.source.data } } : { text: c.text });
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYS }] }, contents: [{ role: 'user', parts }],
    generationConfig: { maxOutputTokens: 6000, thinkingConfig: { thinkingLevel: 'LOW' }, responseMimeType: 'application/json', responseJsonSchema: content.some(c => c.type === 'audio') ? HEARD : SCHEMA },
  });
  let last;
  for (const model of mode === 'watch' ? [...MODELS].reverse() : MODELS) {
    try {
      const r = await fetch(`${GEMINI}${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }, body, signal: AbortSignal.timeout(11000) });
      if (!r.ok) throw new Error(`${model} ${r.status}`);
      const c = (await r.json()).candidates?.[0];
      if (c?.finishReason !== 'STOP') throw new Error(`${model} ${c?.finishReason ?? 'blocked'}`);
      return JSON.parse(c.content.parts.filter(p => !p.thought).map(p => p.text ?? '').join(''));
    } catch (x) {
      last = x; console.error('Gemini failed', x instanceof SyntaxError ? model + ' bad JSON' : x?.message);
    }
  }
  throw last;
}

// 交給 AI 之前，先把文字裡的個資遮掉（圖片沒辦法自動遮）
const hideId = t => t.replace(/(?<![A-Za-z0-9])[A-Za-z][1289]\d{8}(?!\d)/g, '［身分證］');
const hide = t => hideId(t)
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '［信箱］')
  .replace(/(?<!\d)(\+886[\s-]?|0)9\d{2}[\s-]?\d{3}[\s-]?\d{3}(?!\d)/g, '［手機］')
  .replace(/(?<![\d/=\w])\d(?:[\s-]?\d){9,18}(?![\d\w])/g, '［號碼］');

// mode：空白是一對一；called 是群組裡有人叫；watch 是群組裡自動檢查
async function judge(m, env, mode) {
  const raw = m.type === 'text' ? m.text.slice(0, 4000) : '', text = hide(raw);
  try {
    const content = [];
    if (m.type === 'image') {
      const r = await image(m.id, env);
      if (!r.ok) throw new Error('image ' + r.status);
      content.push(await picture(r));
      const lang = !mode && m.userId && (await ask(env, 'profile/' + m.userId))?.language; // 只傳圖時看不出對方用什麼語言，改看 LINE 的語言設定
      if (/^[a-z]{2,3}(-\w+)*$/i.test(lang || '') && !/^zh/i.test(lang)) content.push({ type: 'text', text: `使用者的手機語言是 ${lang}，請用這個語言回答。` });
    }
    if (m.type === 'audio') {
      content.push(await sound(m.id, env));
      content.push({ type: 'text', text: '這是使用者用 LINE 傳來的錄音，可能是國語、台語或別的語言。JSON 最前面多一欄 heard：寫下使用者說的重點，最多 40 字，國語和台語都寫成繁體中文。聽不清楚就留空字串，不要猜。姓名、電話、帳號和身分證號碼不要寫出來。' });
    }
    if (mode === 'called' && m.quotedMessageId) { // 引用圖片時試著讀圖；引用文字時 LINE 不提供內容
      const r = await image(m.quotedMessageId, env).catch(() => null);
      if (r?.ok && /^image\//.test(r.headers.get('content-type') ?? '')) content.push(await picture(r));
      else content.push({ type: 'text', text: '使用者引用了一則你看不到的訊息。如果沒有那則內容就無法回答，用 chat，請對方把文字貼在「照妖鏡」後面，或把圖片單獨傳給你。' });
    }
    if (mode === 'watch') content.push({ type: 'text', text: '這是家人群組裡的一則訊息，沒有人在問你。只有它本身是廣告、推銷或詐騙訊息，才用 danger 或 caution。家人聊天、關心、提醒吃藥、討論買東西，一律用 chat。' });
    content.push({ type: 'text', text: `<訊息>\n${text || (content.some(c => c.type === 'image') ? '（只有圖片，請判讀圖片內容）' : m.type === 'audio' ? '（只有錄音，請判讀錄音內容）' : '（沒有文字）')}\n</訊息>` });
    const a = await (ai(env) === 'claude' ? claude : gemini)(content, env, mode);
    if (!Object.hasOwn(SCHEMA_LEVELS, a?.level) || typeof a.text !== 'string') throw new Error('bad answer');
    env.seen.push('ai:ok');
    if (m.type !== 'audio') return a;
    const heard = hide(typeof a.heard === 'string' ? a.heard : '').trim();
    return heard ? { ...a, heard } : { level: 'chat', text: '我沒有聽清楚。請靠近手機，再說一次，或打字給我。', links: [] };
  } catch (x) {
    env.seen.push('ai:fail');
    console.error('AI failed', x?.status ?? '', x instanceof SyntaxError ? 'bad JSON' : x?.message); // 不記錄長輩傳來的內容
    if (m.type === 'audio') return { level: 'chat', text: '現在聽不了錄音。請過幾分鐘再說一次，或打字給我。急著確認是不是詐騙，請撥 165。', links: ['help'] };
    if (!raw) return { level: 'chat', text: '現在讀不到這張圖片。請過幾分鐘再傳，或把圖片裡的文字打給我。', links: ['claims'] };
    if (!/[\u4e00-\u9fff]/.test(raw)) return { lang: 'en', level: 'chat', text: "The AI is unavailable right now, so I can't check this message yet. Please try again in a few minutes. Before you pay anyone, call 165. For questions about medicine, ask a doctor or pharmacist.", links: ['help'] };
    const b = basic(raw);
    return b.level === 'ok'
      ? { level: 'chat', text: 'AI 現在無法使用，我還不能判斷這則訊息。請過幾分鐘再傳一次。付款前先撥 165，用藥問題請問醫師或藥師。', links: ['claims', 'help'] }
      : b;
  }
}

// 一般文字版，卡片傳不出去時才用。short：群組裡只留重點，不洗版
function format(a, site, short) {
  const [nr, ns, nl] = short ? [1, 1, 1] : [4, 3, 3];
  const w = words(a), t = w.record;
  if (a.alert) { const r = a.alert, t = w.alert; return [t.title(r), t.sub(r), t.name(r.name), t.when(r), t.fair(r), a.meds && w.meds.line(a.meds), a.text, t.more + '\n' + r.url].filter(Boolean).join('\n\n'); }
  if (a.record) return [t.title, t.sub, t.name(a.record.name), t.when(a.record), t.fair, a.meds && w.meds.line(a.meds), a.text, t.more + '\n' + link(site, 'ads=' + encodeURIComponent(a.record.q))].filter(Boolean).join('\n\n');
  const d = a.meds, p = [d && [w.meds.sub(d), ...d.hits.slice(0, 3).map(h => `・${w.meds.row(h)}${w.meds.text(h) && '。' + w.meds.text(h)}`), w.meds.keep].join('\n'), w.LV[a.level], a.heard && w.heard(a.heard), a.text, notes(a)];
  if (a.reasons?.length) p.push(w.why + '\n' + a.reasons.slice(0, nr).map(x => `・${x.quote ? w.q(x.quote) : ''}${x.why}`).join('\n'));
  if (a.steps?.length) p.push(w.next + '\n' + a.steps.slice(0, ns).map(x => '・' + x).join('\n'));
  const links = pages(a).slice(0, nl);
  if (links.length) p.push(w.more + '\n' + links.map(k => `${w.LK[k]}\n${link(site, k)}`).join('\n\n'));
  if (a.basic) p.push(w.basic);
  return p.filter(Boolean).join('\n\n');
}
