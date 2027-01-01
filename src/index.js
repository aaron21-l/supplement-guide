import Anthropic from '@anthropic-ai/sdk';
import { Buffer } from 'node:buffer';
import '../docs/data.js';
import '../docs/tai.js';

const { SYS, LK, V, basic } = globalThis.DATA;
const TAI = globalThis.TAI ?? {};
// LINE 內建的瀏覽器在部分手機上不能唸國語，所以請 LINE 改用手機的瀏覽器打開
const link = (site, k) => `${site}?openExternalBrowser=1#${k}`;
const LV = { danger: '🔴 紅燈：' + V.danger, caution: '🟡 黃燈：' + V.caution, ok: '⚪ ' + V.ok };

const list = items => ({ type: 'array', items });
const str = { type: 'string' };
const obj = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const SCHEMA = obj({
  level: { type: 'string', enum: ['danger', 'caution', 'ok', 'chat'] },
  text: str,
  reasons: list(obj({ quote: str, why: str })),
  steps: list(str),
  links: list({ type: 'string', enum: Object.keys(LK) }),
});
const HELLO = '您好！收到保健食品的廣告或訊息，轉傳給我，或傳截圖過來，我幫您看看哪裡要小心。\n\n請先遮住姓名、電話、身分證與帳號。您傳的內容會交給 AI（Claude）判讀。這是學生專題，不能取代醫師或藥師。';
const JOIN = '大家好，我是保健食品小幫手。\n\n・看到疑似誇大的保健食品廣告或詐騙訊息，我會跳出來提醒。\n・平常聊天，我不會插話。\n・想問我，請在訊息裡打「小幫手」，例如：小幫手，紅麴可以天天吃嗎？\n・圖片請點我的頭像，單獨傳給我看。\n\n群組的訊息會先經過程式比對關鍵字。只有像廣告、或有人叫我的那一則，才會交給 AI（Claude）判讀，AI 公司最多保留 30 天。我們自己不保存聊天內容。\n\n不想要我在這裡，把我移出群組就可以。這是學生專題，不能取代醫師或藥師。';
const CALLED = '我在。請在「小幫手」後面打您想問的事，或把廣告文字貼在後面。圖片請點我的頭像，單獨傳給我看。';

// 群組訊息先在這裡過濾。像廣告或詐騙的才交給 AI，家人平常聊天不會送出去
const PRODUCT = /保健|健康食品|營養(品|補充)|膠囊|益生菌|乳酸菌|葉黃素|魚油|紅麴|納豆|葡萄糖胺|軟骨素|鈣片|B\s*群|維他命|維生素|薑黃|Q\s*10|輔酵素|膠原|苦瓜胜肽|酵素|靈芝|人參|牛樟芝|褐藻|蜂膠|瑪卡|青汁|神藥|藥布|貼布/i;
const SELL = /\d[\d,]*\s*元|NT|\$\s*\d|特價|優惠|團購|買.{0,2}送|免運|訂購|下單|貨到付款|名額|限時|試用|見證|(加|私).{0,3}(LINE|賴)|私訊|轉發|分享出去|最怕|救星|醫[生師].{0,4}(不敢|不說|不會告訴)|https?:\/\//i;
const SCAM = /中獎|領獎|飆股|穩賺|保證獲利|解除分期|帳戶.{0,4}(凍結|異常|監管)|(匯款|轉帳|匯錢).{0,20}(名額|訂金|保證金|領取|解凍)|(給|傳|提供|告訴).{0,8}(驗證碼|提款卡|密碼)/;
// 單純說「轉帳 200 元給你」不算，家人常這樣講
const suspicious = t => t.length >= 12 && (SCAM.test(t) || (PRODUCT.test(t) && SELL.test(t)) || (basic(t.replace(/匯款|匯錢|轉帳|ATM/gi, '')).level !== 'ok' && (PRODUCT.test(t) || SELL.test(t))));

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    env = { ...env, SITE: env.SITE_URL || url.origin + '/' }; // 網頁和機器人放在同一個網址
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
  const token = env.LINE_CHANNEL_ACCESS_TOKEN, key = env.ANTHROPIC_API_KEY;
  const [me, hook, ai] = await Promise.all([
    token && ask(env, 'info'), token && ask(env, 'channel/webhook/endpoint'),
    key && fetch('https://api.anthropic.com/v1/models/claude-opus-5-6', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } }).then(r => r.status).catch(() => 0),
  ]);
  const want = env.SITE + 'webhook', li = (ok, t) => `<li>${ok ? '✅' : '❌'} ${t}</li>`;
  return page('機器人設定檢查', '<ul>'
    + li(env.LINE_CHANNEL_SECRET, env.LINE_CHANNEL_SECRET ? 'LINE_CHANNEL_SECRET 已經填了。對不對，要在 LINE 按 Verify 才知道。' : '還沒填 LINE_CHANNEL_SECRET。')
    + li(me, me ? `LINE_CHANNEL_ACCESS_TOKEN 可以用，帳號是「${safe(me.displayName)}」。` : token ? 'LINE_CHANNEL_ACCESS_TOKEN 不能用，請重新複製一次。' : '還沒填 LINE_CHANNEL_ACCESS_TOKEN。')
    + li(hook?.active && hook.endpoint === want, hook?.endpoint === want ? (hook.active ? 'Webhook 已經接好。' : 'Webhook 網址對了，但是 Use webhook 還沒打開。') : `請把 LINE 的 Webhook URL 填成 ${safe(want)}`)
    + li(ai === 200, ai === 200 ? 'ANTHROPIC_API_KEY 可以用。帳戶還要有餘額，AI 才會回答。' : key ? `ANTHROPIC_API_KEY 不能用（代碼 ${ai}），請重新複製一次。` : '還沒填 ANTHROPIC_API_KEY。機器人仍會回覆，但只做關鍵字檢查。')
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
  let out, extra = [];
  if (e.type === 'follow') out = HELLO;
  else if (e.type !== 'message') return;
  else if (m.type !== 'text' && m.type !== 'image') out = '我目前只看得懂文字和圖片。請把訊息文字複製給我，或傳截圖。';
  else {
    await line(env, 'chat/loading/start', { chatId: e.source.userId, loadingSeconds: 30 }).catch(() => {});
    const a = await judge(m, env);
    out = format(a, env.SITE);
    extra = [...voice(a, env.SITE), ...family(a, env.SITE)];
  }
  await reply(e, env, [{ type: 'text', text: out.slice(0, 4900) }, ...extra]);
}

async function reply(e, env, messages) {
  const r = await line(env, 'message/reply', { replyToken: e.replyToken, messages });
  if (!r.ok) console.error('LINE reply failed', r.status, await r.text());
}

// 群組模式：有人叫「小幫手」才回答；沒人叫時，只在紅燈或黃燈時提醒，其他一律安靜
async function group(e, env) {
  if (e.type === 'join') return reply(e, env, [{ type: 'text', text: JOIN }]);
  const m = e.message;
  if (e.type !== 'message' || m.type !== 'text') return;
  const me = (m.mention?.mentionees ?? []).filter(x => x.isSelf).sort((a, b) => b.index - a.index);
  const called = me.length > 0 || m.text.includes('小幫手');
  if (!called && !suspicious(m.text)) return;
  let text = m.text;
  for (const x of me) text = text.slice(0, x.index) + text.slice(x.index + x.length);
  if (called) text = text.replace(/[@＠]?(保健食品)?小幫手[\s，,、:：!！]*/g, ' ').trim();
  const quote = m.quoteToken ? { quoteToken: m.quoteToken } : {};
  if (called && !text && !m.quotedMessageId) return reply(e, env, [{ type: 'text', text: CALLED, ...quote }]);
  const a = await judge({ ...m, text }, env, called ? 'called' : 'watch');
  if (!called && a.level !== 'danger' && !(a.level === 'caution' && !a.basic)) return; // AI 無法使用時，只有很明顯的才提醒
  const clip = called || a.level === 'danger' ? voice(a, env.SITE) : [];
  await reply(e, env, [{ type: 'text', text: format(a, env.SITE, true).slice(0, 4900), ...quote }, ...clip]);
}

// 台語錄音：紅黃燈先念提醒；只是提問時，念相關那一類的說明
function voice(a, site) {
  const id = TAI[a.level] ? a.level : (a.links ?? []).find(k => TAI[k]);
  return id ? [{ type: 'audio', originalContentUrl: new URL(`audio/${id}.mp3`, site).href, duration: TAI[id] }] : [];
}

// 有疑慮時，一鍵傳給家人（由長輩自己按下才會送出）
function family(a, site) {
  if (a.level !== 'danger' && a.level !== 'caution') return [];
  const uri = 'https://line.me/R/share?text=' + encodeURIComponent(`我收到一則保健食品訊息，小幫手說：${V[a.level]}。可以幫我看看嗎？\n${link(site, 'claims')}`);
  return [{ type: 'template', altText: '傳給家人一起看', template: { type: 'buttons', text: '要不要請家人一起看？', actions: [{ type: 'uri', label: '傳給家人', uri }] } }];
}

const image = (id, env) => fetch(`https://api-data.line.me/v2/bot/message/${id}/content`, { headers: { authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}` } });
const picture = async r => ({ type: 'image', source: { type: 'base64', media_type: (r.headers.get('content-type') || 'image/jpeg').split(';')[0], data: Buffer.from(await r.arrayBuffer()).toString('base64') } });

// mode：空白是一對一；called 是群組裡有人叫；watch 是群組裡自動檢查
async function judge(m, env, mode) {
  const text = m.type === 'text' ? m.text.slice(0, 4000) : '';
  try {
    const content = [];
    if (m.type === 'image') {
      const r = await image(m.id, env);
      if (!r.ok) throw new Error('image ' + r.status);
      content.push(await picture(r));
    }
    if (mode === 'called' && m.quotedMessageId) { // 引用圖片時試著讀圖；引用文字時 LINE 不提供內容
      const r = await image(m.quotedMessageId, env).catch(() => null);
      if (r?.ok && /^image\//.test(r.headers.get('content-type') ?? '')) content.push(await picture(r));
      else content.push({ type: 'text', text: '使用者引用了一則你看不到的訊息。如果沒有那則內容就無法回答，用 chat，請對方把文字貼在「小幫手」後面，或把圖片單獨傳給你。' });
    }
    if (mode === 'watch') content.push({ type: 'text', text: '這是家人群組裡的一則訊息，沒有人在問你。只有它本身是廣告、推銷或詐騙訊息，才用 danger 或 caution。家人聊天、關心、提醒吃藥、討論買東西，一律用 chat。' });
    content.push({ type: 'text', text: `<訊息>\n${text || (content.some(c => c.type === 'image') ? '（只有圖片，請判讀圖片內容）' : '（沒有文字）')}\n</訊息>` });
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 0, timeout: 22000 });
    const r = await client.beta.messages.create({
      model: 'claude-opus-5-6', max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      system: SYS, messages: [{ role: 'user', content }],
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    });
    if (r.stop_reason !== 'end_turn') throw new Error('stop ' + r.stop_reason);
    return JSON.parse(r.content.filter(b => b.type === 'text').map(b => b.text).join(''));
  } catch (x) {
    console.error('AI failed', x?.status ?? '', x instanceof SyntaxError ? 'bad JSON' : x?.message); // 不記錄長輩傳來的內容
    if (!text) return { level: 'chat', text: '現在讀不到這張圖片。請過幾分鐘再傳，或把圖片裡的文字打給我。', links: ['claims'] };
    const b = basic(text);
    return b.level === 'ok'
      ? { level: 'chat', text: 'AI 現在無法使用，我還不能判斷這則訊息。請過幾分鐘再傳一次。付款前先撥 165，用藥問題請問醫師或藥師。', links: ['claims', 'help'] }
      : b;
  }
}

// short：群組裡只留重點，不洗版
function format(a, site, short) {
  const [nr, ns, nl] = short ? [2, 1, 1] : [4, 3, 3];
  const p = [LV[a.level], a.text];
  if (a.reasons?.length) p.push('要注意的地方\n' + a.reasons.slice(0, nr).map(x => `・${x.quote ? `「${x.quote}」：` : ''}${x.why}`).join('\n'));
  if (a.steps?.length) p.push('現在可以這樣做\n' + a.steps.slice(0, ns).map(x => '・' + x).join('\n'));
  const links = [...new Set(a.links ?? [])].filter(k => Object.hasOwn(LK, k)).slice(0, nl);
  if (links.length) p.push('點網址看更多\n' + links.map(k => `${LK[k]}\n${link(site, k)}`).join('\n\n'));
  if (a.basic) p.push('（AI 現在無法使用，這是關鍵字初步檢查，可能漏看。）');
  return p.filter(Boolean).join('\n\n');
}
