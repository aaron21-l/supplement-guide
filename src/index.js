import Anthropic from '@anthropic-ai/sdk';
import { Buffer } from 'node:buffer';
import '../docs/data.js';
import '../docs/tai.js';
import { answer, greeting, notice } from './card.js';

const { SYS, LK, V, basic } = globalThis.DATA;
const TAI = globalThis.TAI ?? {};
// LINE 內建的瀏覽器在部分手機上不能唸國語，所以請 LINE 改用手機的瀏覽器打開
const link = (site, k) => `${site}?openExternalBrowser=1#${k}`;
const SCHEMA_LEVELS = { danger: 1, caution: 1, ok: 1, chat: 1 };
// 固定文字的兩種語言。回覆內容由 AI 用對方的語言寫；中文以外的語言，標題和按鈕用英文
const EN = {
  LV: { danger: "🔴 Red: Don't buy it or send money for now", caution: '🟡 Yellow: Check before you decide', ok: "⚪ No clear warning signs, but that doesn't mean it works" },
  LK: { all: '12 common supplements', claims: 'Warning signs in ads', label: 'The official health food mark', help: 'Helplines', 'fish-oil': 'Fish oil', lutein: 'Lutein', probiotic: 'Probiotics', 'red-yeast-rice': 'Red yeast rice', glucosamine: 'Glucosamine', calcium: 'Calcium', 'b-complex': 'B vitamins', curcumin: 'Curcumin', coq10: 'CoQ10', collagen: 'Collagen', 'bitter-melon': 'Bitter melon', enzymes: 'Enzymes' },
  why: 'What to watch for', next: 'What to do next', more: 'Read more (in Chinese)', q: x => `"${x}": `,
  basic: '(AI is unavailable right now. This is only a keyword check and may miss things.)',
  share: a => `I got a message about a supplement. The ad checker says: ${EN.LV[a.level].slice(3)}. Could you take a look?`, send: 'Ask your family to take a look',
  card: { danger: ['Red', "Don't buy it or send money for now"], caution: ['Yellow', 'Check before you decide'], ok: ['No clear warning signs', "But that doesn't mean it works"], chat: ['Supplement Ad Checker'] },
  tap: 'Tap to read more (in Chinese)', call: 'Call 165 (anti-fraud hotline)', about: x => `About this message: "${x}"`,
};
const ZH = {
  LV: { danger: '🔴 紅燈：' + V.danger, caution: '🟡 黃燈：' + V.caution, ok: '⚪ ' + V.ok }, LK,
  why: '要注意的地方', next: '現在可以這樣做', more: '點網址看更多', q: x => `「${x}」：`,
  basic: '（AI 現在無法使用，這是關鍵字初步檢查，可能漏看。）',
  share: a => `我收到一則保健食品訊息，照妖鏡說：${V[a.level]}。可以幫我看看嗎？`, send: '傳給家人一起看',
  card: { danger: ['紅燈', V.danger], caution: ['黃燈', V.caution], ok: ['沒有明顯警訊', '但不代表有效'], chat: ['保健食品照妖鏡'] },
  tap: '點按鈕看更多', call: '打 165 反詐騙專線', about: x => `關於這則訊息：「${x}」`,
};
const words = a => a.lang && a.lang !== 'zh' ? EN : ZH;

const list = items => ({ type: 'array', items });
const str = { type: 'string' };
const obj = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const SCHEMA = obj({
  level: { type: 'string', enum: ['danger', 'caution', 'ok', 'chat'] },
  text: str,
  reasons: list(obj({ quote: str, why: str })),
  steps: list(str),
  links: list({ type: 'string', enum: Object.keys(LK) }),
  lang: { type: 'string', enum: ['zh', 'en', 'other'] },
});
// 用哪一家 AI：有 Claude 金鑰就用 Claude，沒有才用 Google。兩個都沒有時只做關鍵字檢查
const ai = env => env.ANTHROPIC_API_KEY ? 'claude' : env.GEMINI_API_KEY ? 'gemini' : '';
// 隱私說明要和實際使用的服務一致。Google 免費版會用內容改進產品，也可能有人工查看
const WHERE = {
  claude: ['內容會交給 AI（Claude）判斷，AI 公司最多保留 30 天。', 'An AI (Claude) checks what you send. Its provider may keep it for up to 30 days.'],
  gemini: ['內容會交給 Google 的 AI 判斷，可能被用來改進服務，也可能有人查看。', "Google's AI checks what you send. It may be used to improve their services and may be seen by reviewers."],
  '': ['目前只比對關鍵字，內容不會交給 AI。', 'For now your message is only checked against keywords. It is not sent to an AI.'],
};
const hello = env => [`您好，我是「保健食品照妖鏡」🔍

看到保健食品廣告，先別急著買！
把文字或截圖傳給我，我幫您看看有沒有誇大或詐騙的跡象。

🔴 紅燈：先不要買
🟡 黃燈：先查清楚
⚪ 沒有明顯警訊，但不代表有效

請先遮住姓名、電話和帳號。${WHERE[ai(env)][0]}

我不能代替醫師或藥師。
懷疑被騙，請撥 165。`, `Hi, I'm your Supplement Ad Checker 🔍

Seen a supplement ad? Don't buy it yet!
Send me the text or a screenshot, and I'll look for signs of exaggeration or fraud.

🔴 Red: Don't buy it for now
🟡 Yellow: Check before you decide
⚪ No clear warning signs, but that doesn't mean it works

Please hide names, phone numbers and account details first. ${WHERE[ai(env)][1]}

I can't replace your doctor or pharmacist.
Think you've been scammed? Call 165 (Taiwan's anti-fraud hotline).`];
const HINT = ['往左滑看英文版\nSwipe left for English', 'Swipe left for Chinese\n往左滑看中文版'];
const CANT = '我目前只看得懂文字和圖片。\n\n請把訊息文字複製給我，或傳截圖。\n\nI can only read text and pictures. Please paste the text or send a screenshot.';
const join = env => `大家好，我是「保健食品照妖鏡」。

・看到疑似誇大的保健食品廣告或詐騙訊息，我會跳出來提醒。
・平常聊天，我不會插話。
・想問我，請在訊息裡打「照妖鏡」，例如：照妖鏡，紅麴有沒有用？
・圖片請點我的頭像，單獨傳給我看。

群組的訊息會先經過程式比對關鍵字。${ai(env) ? '只有像廣告、或有人叫我的那一則，' : ''}${WHERE[ai(env)][0]}我們自己不保存聊天內容，也請不要在叫我的訊息裡寫個人資料。

不想要我在這裡，把我移出群組就可以。這是學生專題，不能取代醫師或藥師。`;
const CALL = /小幫手|照妖鏡/; // 兩個叫法都可以
const CALLED = '我在。\n\n請在「照妖鏡」後面打您想問的事，或把廣告文字貼在後面。圖片請點我的頭像，單獨傳給我看。';

// 群組訊息先在這裡過濾。像廣告或詐騙的才交給 AI，家人平常聊天不會送出去
const PRODUCT = /保健|健康食品|營養(品|補充)|膠囊|益生菌|乳酸菌|葉黃素|魚油|紅麴|納豆|葡萄糖胺|軟骨素|鈣片|B\s*群|維他命|維生素|薑黃|Q\s*10|輔酵素|膠原|苦瓜胜肽|酵素|靈芝|人參|牛樟芝|褐藻|蜂膠|瑪卡|青汁|神藥|藥布|貼布/i;
const SELL = /\d[\d,]*\s*元|NT|\$\s*\d|特價|優惠|團購|買.{0,2}送|免運|訂購|下單|貨到付款|名額|限時|試用|見證|(加|私).{0,3}(LINE|賴)|私訊|轉發|分享出去|最怕|救星|醫[生師].{0,4}(不敢|不說|不會告訴)|https?:\/\//i;
const SCAM = /中獎|領獎|飆股|穩賺|保證獲利|解除分期|帳戶.{0,4}(凍結|異常|監管)|(匯款|轉帳|匯錢).{0,20}(名額|訂金|保證金|領取|解凍)|(給|傳|提供|告訴).{0,8}(驗證碼|提款卡|密碼)/;
// 單純說「轉帳 200 元給你」不算，家人常這樣講
const suspicious = t => t.length >= 12 && (SCAM.test(t) || (PRODUCT.test(t) && SELL.test(t)) || (basic(t.replace(/匯款|匯錢|轉帳|ATM/gi, '')).level !== 'ok' && (PRODUCT.test(t) || SELL.test(t))));

const KEYS = ['LINE_CHANNEL_SECRET', 'LINE_CHANNEL_ACCESS_TOKEN', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY'];

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    env = { ...env, SITE: env.SITE_URL || url.origin + '/' }; // 網頁和機器人放在同一個網址
    for (const k of KEYS) env[k] = (env[k] ?? '').trim(); // 貼金鑰時常多帶到空白或換行
    if (req.method === 'GET') {
      if (url.pathname === '/line') return addFriend(env);
      if (url.pathname === '/status') return status(env);
      return Response.redirect(url.origin + '/', 302);
    }
    if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
    const raw = await req.text();
    if (!await signed(raw, req.headers.get('x-line-signature'), env.LINE_CHANNEL_SECRET)) return new Response('bad signature', { status: 401 });
    // 先回 200 給 LINE，再處理訊息；Cloudflare 最多再給 30 秒
    for (const e of JSON.parse(raw).events ?? []) ctx.waitUntil(handle(e, env).catch(x => console.error('event failed', x?.message)));
    return new Response('ok');
  },
};

const ask = (env, path) => fetch('https://api.line.me/v2/bot/' + path, { headers: { authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}` } }).then(r => r.ok ? r.json() : null).catch(() => null);
const page = (title, body) => new Response(`<!DOCTYPE html><html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>body{font:20px/1.7 system-ui,sans-serif;max-width:40em;margin:0 auto;padding:24px;color:#2b2118;background:#fff}h1{font-size:32px}li{margin:14px 0}a{color:#1f5c3a}</style><h1>${title}</h1>${body}</html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
const safe = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// 網頁上「傳給小幫手看」按鈕：自動帶到這個官方帳號的加好友頁
async function addFriend(env) {
  const me = env.LINE_CHANNEL_ACCESS_TOKEN && await ask(env, 'info');
  return me?.basicId ? Response.redirect('https://line.me/R/ti/p/' + encodeURIComponent(me.basicId), 302) : page('LINE 小幫手還沒開放', '<p>請過一陣子再試。急著確認是不是詐騙，請撥 165。</p><p><a href="/">回到白話站</a></p>');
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
  const samples = me ? [greeting(hello(env), HINT), notice(join(env)), ...['danger', 'caution', 'ok', 'chat'].map(level => { const a = { ...ad, level, text: why }; return card(a, env.SITE, { share: family(a, env.SITE) }); }), card({ ...ad, level: 'danger', text: why, lang: 'en' }, env.SITE, { short: true, about: why })] : [];
  const fine = (await Promise.all([samples.slice(0, 4), samples.slice(4)].map(messages => messages.length ? line(env, 'message/validate/reply', { messages }).then(async r => r.ok || void console.error('card refused', await r.text())).catch(() => false) : true))).every(Boolean);
  const want = env.SITE + 'webhook', li = (ok, t) => `<li>${ok ? '✅' : '❌'} ${t}</li>`;
  return page('機器人設定檢查', '<ul>'
    + li(env.LINE_CHANNEL_SECRET, env.LINE_CHANNEL_SECRET ? 'LINE_CHANNEL_SECRET 已經填了。對不對，要在 LINE 按 Verify 才知道。' : '還沒填 LINE_CHANNEL_SECRET。')
    + li(me, me ? `LINE_CHANNEL_ACCESS_TOKEN 可以用，帳號是「${safe(me.displayName)}」。` : token ? 'LINE_CHANNEL_ACCESS_TOKEN 不能用，請重新複製一次。' : '還沒填 LINE_CHANNEL_ACCESS_TOKEN。')
    + li(hook?.active && hook.endpoint === want, hook?.endpoint === want ? (hook.active ? 'Webhook 已經接好。' : 'Webhook 網址對了，但是 Use webhook 還沒打開。') : `請把 LINE 的 Webhook URL 填成 ${safe(want)}`)
    + li(code === 200, !who ? '還沒填 AI 金鑰，GEMINI_API_KEY（Google，有免費額度）或 ANTHROPIC_API_KEY（Claude，要付費）擇一。機器人仍會回覆，但只做關鍵字檢查。'
      : code === 200 ? `${name} 可以用。${who === 'claude' ? '帳戶還要有餘額，AI 才會回答。' : '免費額度每天有上限，用完會改用關鍵字檢查。'}`
      : code === 'location' ? 'Google 說目前的伺服器位置不能使用。金鑰可能沒問題，請過幾分鐘再打開這一頁。'
      : `${name} 不能用（代碼 ${code}），請重新複製一次。`)
    + (me ? li(fine, fine ? '大字卡片的格式通過 LINE 檢查。' : '大字卡片的格式沒有通過 LINE 檢查，會改傳一般文字。') : '')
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

async function handle(e, env) {
  if (!e.replyToken || e.deliveryContext?.isRedelivery) return;
  if (e.source?.type === 'group' || e.source?.type === 'room') return group(e, env);
  if (e.source?.type !== 'user') return;
  const m = e.message;
  if (e.type === 'follow') { // 兩種語言各一張卡片，手機不是中文的人先看到英文
    const t = hello(env), lang = (await ask(env, 'profile/' + e.source.userId))?.language, en = lang && !/^zh/i.test(lang);
    return reply(e, env, [en ? greeting([...t].reverse(), [...HINT].reverse()) : greeting(t, HINT)], t.join('\n\n——————————\n\n'));
  }
  if (e.type !== 'message') return;
  if (m.type !== 'text' && m.type !== 'image') return reply(e, env, [notice(CANT)], CANT);
  await line(env, 'chat/loading/start', { chatId: e.source.userId, loadingSeconds: 30 }).catch(() => {});
  const a = await judge({ ...m, userId: e.source.userId }, env);
  await reply(e, env, [card(a, env.SITE, { share: family(a, env.SITE) }), ...voice(a, env.SITE)], format(a, env.SITE));
}

// 文字都放進大字卡片。萬一 LINE 不收這張卡片，改傳一般文字，至少要有回答
const pages = a => [...new Set(a.links ?? [])].filter(k => Object.hasOwn(LK, k));
const card = (a, site, more) => answer(a, words(a), { links: pages(a).map(k => ({ label: words(a).LK[k], uri: link(site, k) })), ...more });
async function reply(e, env, messages, plain) {
  const send = m => line(env, 'message/reply', { replyToken: e.replyToken, messages: m });
  let r = await send(messages);
  if (r.status === 400) {
    console.error('LINE refused the card', await r.text());
    r = await send([{ type: 'text', text: plain.slice(0, 4900) }]);
  }
  if (!r.ok) console.error('LINE reply failed', r.status, await r.text());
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
  if (called && !text && !m.quotedMessageId) return reply(e, env, [notice(CALLED)], CALLED);
  const a = await judge({ ...m, text }, env, called ? 'called' : 'watch');
  if (!called && a.level !== 'danger' && !(a.level === 'caution' && !a.basic)) return; // AI 無法使用時，只有很明顯的才提醒
  const clip = called || a.level === 'danger' ? voice(a, env.SITE) : [];
  // 卡片不能引用原訊息，所以把原訊息的開頭寫在卡片裡
  await reply(e, env, [card(a, env.SITE, { short: true, about: hide(text).replace(/\s+/g, ' ') }), ...clip], format(a, env.SITE, true));
}

// 台語錄音：紅黃燈先念提醒；只是提問時，念相關那一類的說明
function voice(a, site) {
  if (words(a) === EN) return []; // 語音只有台語
  const id = TAI[a.level] ? a.level : (a.links ?? []).find(k => TAI[k]);
  return id ? [{ type: 'audio', originalContentUrl: new URL(`audio/${id}.mp3`, site).href, duration: TAI[id] }] : [];
}

// 有疑慮時，一鍵傳給家人（由長輩自己按下才會送出）
function family(a, site) {
  return a.level === 'danger' || a.level === 'caution' ? 'https://line.me/R/share?text=' + encodeURIComponent(`${words(a).share(a)}\n${link(site, 'claims')}`) : '';
}

const image = (id, env) => fetch(`https://api-data.line.me/v2/bot/message/${id}/content`, { headers: { authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}` } });
const picture = async r => ({ type: 'image', source: { type: 'base64', media_type: (r.headers.get('content-type') || 'image/jpeg').split(';')[0], data: Buffer.from(await r.arrayBuffer()).toString('base64') } });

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
  const parts = content.map(c => c.type === 'image' ? { inlineData: { mimeType: c.source.media_type, data: c.source.data } } : { text: c.text });
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYS }] }, contents: [{ role: 'user', parts }],
    generationConfig: { maxOutputTokens: 6000, thinkingConfig: { thinkingLevel: 'LOW' }, responseMimeType: 'application/json', responseJsonSchema: SCHEMA },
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
const hide = t => t
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '［信箱］')
  .replace(/(?<![A-Za-z0-9])[A-Za-z][1289]\d{8}(?!\d)/g, '［身分證］')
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
    if (mode === 'called' && m.quotedMessageId) { // 引用圖片時試著讀圖；引用文字時 LINE 不提供內容
      const r = await image(m.quotedMessageId, env).catch(() => null);
      if (r?.ok && /^image\//.test(r.headers.get('content-type') ?? '')) content.push(await picture(r));
      else content.push({ type: 'text', text: '使用者引用了一則你看不到的訊息。如果沒有那則內容就無法回答，用 chat，請對方把文字貼在「照妖鏡」後面，或把圖片單獨傳給你。' });
    }
    if (mode === 'watch') content.push({ type: 'text', text: '這是家人群組裡的一則訊息，沒有人在問你。只有它本身是廣告、推銷或詐騙訊息，才用 danger 或 caution。家人聊天、關心、提醒吃藥、討論買東西，一律用 chat。' });
    content.push({ type: 'text', text: `<訊息>\n${text || (content.some(c => c.type === 'image') ? '（只有圖片，請判讀圖片內容）' : '（沒有文字）')}\n</訊息>` });
    const a = await (ai(env) === 'claude' ? claude : gemini)(content, env, mode);
    if (!Object.hasOwn(SCHEMA_LEVELS, a?.level) || typeof a.text !== 'string') throw new Error('bad answer');
    return a;
  } catch (x) {
    console.error('AI failed', x?.status ?? '', x instanceof SyntaxError ? 'bad JSON' : x?.message); // 不記錄長輩傳來的內容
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
  const w = words(a), p = [w.LV[a.level], a.text];
  if (a.reasons?.length) p.push(w.why + '\n' + a.reasons.slice(0, nr).map(x => `・${x.quote ? w.q(x.quote) : ''}${x.why}`).join('\n'));
  if (a.steps?.length) p.push(w.next + '\n' + a.steps.slice(0, ns).map(x => '・' + x).join('\n'));
  const links = pages(a).slice(0, nl);
  if (links.length) p.push(w.more + '\n' + links.map(k => `${w.LK[k]}\n${link(site, k)}`).join('\n\n'));
  if (a.basic) p.push(w.basic);
  return p.filter(Boolean).join('\n\n');
}
