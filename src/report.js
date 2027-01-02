// 「回報問題」：LINE 選單和網站的「聯絡我們」都送到這裡，小組在 /admin/reports 看。
// 只存選了哪一種、寫了什麼、什麼時候。不存 LINE 帳號，也不交給 AI。想收到回覆的人，在網站自己留聯絡方式
import { createHmac, randomBytes } from 'node:crypto';
import { notice, sheet } from './card.js';

const DAY = 86400e3;
export const KEEP = 90; // 幾天後自動刪除
export const MAX = 1000; // 最多幾個字
const LIMIT = { each: 10, all: 300 }; // 一天最多幾筆：同一個人、全部加起來。擋掉亂灌的
export const KINDS = [
  { id: 'light', name: '燈號或判斷不對', ask: '是哪個產品？您覺得哪裡不對？' },
  { id: 'data', name: '產品資料有錯', ask: '是哪個產品？哪裡寫錯了？' },
  { id: 'read', name: '看不懂或字太小', ask: '哪一句看不懂？哪裡看不清楚？' },
  { id: 'broken', name: '功能不能用', ask: '您按了什麼？後來怎麼了？' },
  { id: 'other', name: '其他', ask: '請告訴我們是什麼事。' },
];
const kind = id => KINDS.find(k => k.id === id);

// 全部的回報放在 Cloudflare 的一個 Durable Object。senders 只用來擋亂灌，和回報對不起來，一天後刪除
export class Reports {
  constructor(ctx) {
    this.box = ctx.storage; this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, t INTEGER, src TEXT, kind TEXT, text TEXT, reply TEXT, done INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS senders (t INTEGER, who TEXT)');
  }
  all(q, ...a) { return [...this.sql.exec(q, ...a)]; }
  async fetch(req) {
    const { op, id, who, report: r, done } = await req.json(), now = Date.now();
    await this.alarm();
    const has = () => this.all('SELECT id FROM reports WHERE id = ?', id).length > 0;
    if (op === 'save') {
      const mine = this.all('SELECT t FROM senders WHERE who = ?', who).map(x => x.t);
      if (!r.text && mine.some(t => now - t < 60e3)) return Response.json({ again: true }); // 手抖連按兩下，只算一次
      if (mine.length >= LIMIT.each || this.all('SELECT COUNT(*) AS n FROM senders')[0].n >= LIMIT.all) return Response.json({ full: true });
      const made = [...randomBytes(10)].map(b => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b & 31]).join(''); // 編號猜不到，拿著編號的人才能刪
      this.all('INSERT INTO senders VALUES (?, ?)', now, who);
      this.all('INSERT INTO reports VALUES (?, ?, ?, ?, ?, ?, 0)', made, now, r.src, r.kind, r.text, r.reply);
      await this.alarm();
      return Response.json({ id: made });
    }
    if (op === 'drop') { const had = has(); this.all('DELETE FROM reports WHERE id = ?', id); return Response.json({ gone: had }); }
    if (op === 'mark') this.all('UPDATE reports SET done = ? WHERE id = ?', done ? 1 : 0, id);
    if (op === 'list') return Response.json({ open: this.all('SELECT COUNT(*) AS n FROM reports WHERE done = 0')[0].n, rows: this.all('SELECT * FROM reports ORDER BY done, t DESC LIMIT 300') });
    return Response.json({});
  }
  // 刪掉到期的，再排下一次。每次有人用到時也會順便做
  async alarm() {
    const now = Date.now();
    this.all('DELETE FROM senders WHERE t <= ?', now - DAY); this.all('DELETE FROM reports WHERE t <= ?', now - KEEP * DAY);
    const s = this.all('SELECT MIN(t) AS t FROM senders')[0]?.t, r = this.all('SELECT MIN(t) AS t FROM reports')[0]?.t;
    const next = Math.min(s ? s + DAY : Infinity, r ? r + KEEP * DAY : Infinity);
    if (next < Infinity) await this.box.setAlarm(next);
  }
}
// 存不進去或讀不到時回傳 null，呼叫的地方要告訴對方沒有送出去
export async function store(ctx, body) {
  const ns = ctx?.exports?.Reports;
  if (!ns) return null;
  try {
    const r = await ns.get(ns.idFromName('main')).fetch('https://reports/', { method: 'POST', body: JSON.stringify(body) });
    if (!r.ok) throw new Error('reports ' + r.status);
    return await r.json();
  } catch (x) { console.error('reports failed', x?.message); return null; }
}
// 擋亂灌用的代碼：每天換一次，看不出是誰，也不能把兩天的連起來
const code = (env, from) => createHmac('sha256', env.LINE_CHANNEL_SECRET || env.ADMIN_PASSWORD || 'none').update(`report ${Math.floor(Date.now() / DAY)} ${from}`).digest('base64url').slice(0, 16);
// 同一個網路算同一個人。IPv6 只看前半段
export const net = req => { const ip = req.headers.get('cf-connecting-ip') ?? ''; return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; };
const clean = (t, n) => [...String(t ?? '').replace(/[^\P{C}\n]/gu, '').trim()].slice(0, n).join('');

// 網站「聯絡我們」的文字框。mask 會遮掉身分證號碼
export async function receive(raw, req, env, ctx, mask, count) {
  const no = (error, status) => Response.json({ error }, { status });
  if (req.headers.get('origin') !== new URL(req.url).origin) return no('origin', 403);
  let x; try { x = raw.length > 9000 ? null : JSON.parse(raw); } catch { /* 下面會回 400 */ }
  if (!x || typeof x !== 'object') return no('bad', 400);
  if (x.drop) { const r = await store(ctx, { op: 'drop', id: String(x.drop) }); return r ? Response.json(r) : no('lost', 503); }
  const text = mask(clean(x.text, MAX)), reply = clean(x.reply, 100).replace(/\n/g, ' ');
  if (!text) return no('empty', 400);
  if (x.site) return Response.json({ id: '' }); // 人看不到的欄位有字，是自動程式填的，不存
  const r = await store(ctx, { op: 'save', who: code(env, 'net ' + net(req)), report: { src: 'web', kind: 'other', text, reply } });
  if (!r) return no('lost', 503);
  if (r.full) return no('full', 429);
  count(['report:web']);
  return Response.json(r);
}

const press = (label, data) => ({ type: 'postback', label, data, displayText: label });
const page = (site, file, part) => `${site}${file}?openExternalBrowser=1#${part}`;
const pick = () => sheet('🛠️ 哪裡有問題？', [{ text: '按一個，告訴我們哪裡不好。' }], [...KINDS.map(k => [[k.name, press(k.name, 'report:ask:' + k.id), 'plain']]), [['被騙了？打 165', 'tel:165', 'red']]]);
// 「我要寫」會打開鍵盤，先幫忙填好開頭。有這個開頭，才知道這句話是回報，不是要查的廣告
const more = (k, site) => sheet('🛠️ ' + k.name, [
  { text: '想多說一句嗎？', bold: true },
  { text: k.ask },
  { text: `・按「我要寫」，接在冒號後面打字\n・您選的和寫的會存起來給小組看，不記您是誰，${KEEP} 天後刪掉\n・不要寫姓名、電話和在吃什麼藥`, size: 16 },
  { text: '鍵盤沒有跳出來，請打「回報：」再寫。', size: 15, soft: true },
], [
  [['我要寫', { type: 'postback', label: '我要寫', data: 'report:write', inputOption: 'openKeyboard', fillInText: `回報「${k.name}」：` }, 'green']],
  [['不寫，直接送出', press('不寫，直接送出', 'report:send:' + k.id), 'plain'], ['看完整說明', page(site, 'privacy.html', 'report'), 'plain']],
]);
const thanks = (r, site) => sheet('✅ 收到了，謝謝您', [
  { text: '小組會查，寫錯的就改。' },
  { text: '我們不知道您是誰，沒辦法在這裡回覆。想收到回覆，請到網站的「聯絡我們」寫。', size: 16 },
], [...(r.id ? [[['刪掉這筆回報', press('刪掉這筆回報', 'report:drop:' + r.id), 'plain']]] : []), [['到網站寫', page(site, '', 'contact'), 'plain']]]);
const SAY = {
  lost: '🛠️ 現在送不出去\n\n請過幾分鐘再試一次。懷疑被騙，請直接撥 165。',
  full: '🛠️ 今天的回報滿了\n\n請明天再告訴我們。懷疑被騙，請直接撥 165。',
  gone: '🛠️ 已經刪掉了\n\n您剛才送出的那筆回報，我們這裡已經沒有了。',
  none: '🛠️ 這筆已經不在了\n\n可能已經刪掉，或放超過 ' + KEEP + ' 天了。',
  group: '🛠️ 請單獨告訴我\n\n請點我的頭像，到一對一的聊天室，按選單的「回報問題」。',
};
export const ALONE = notice(SAY.group);

const OPEN = /^(我(要|想|想要))?(回報|反應)(問題|錯誤)?$|^(怎麼|哪裡|要在哪裡|我要怎麼)回報(問題)?$|^(我?要?)?聯絡(我們|你們)$|^意見(回饋|反應)$/;
// 打字回報：「回報：…」或按鈕填好的「回報「…」：…」。其他「回報」開頭的話可能是廣告，照平常判斷
export function typed(t) {
  const m = t.match(/^\s*回報\s*[「『]?\s*([^」』：:\n]{0,10}?)\s*[」』]?\s*[:：]([\s\S]*)$/), k = m && KINDS.find(x => x.name === m[1]);
  if (m && (k || ['', '問題'].includes(m[1]))) return { kind: k?.id, text: m[2].trim() };
  return OPEN.test(t.replace(/[\s。．.！!？?，,]/g, '')) ? {} : null;
}
// 處理選單、卡片上的按鈕（data），和打字的回報（said）。回傳要傳的卡片
export async function report(data, said, ctx, env, user) {
  const [, op, id] = (data ?? '').split(':'), count = k => env.seen.push('report:' + k);
  if (op === 'write') return; // 鍵盤已經打開了，不用再說話
  if (op === 'ask' && kind(id)) return more(kind(id), env.SITE);
  if (op === 'drop') { const r = await store(ctx, { op: 'drop', id: id ?? '' }); return notice(SAY[!r ? 'lost' : r.gone ? 'gone' : 'none']); }
  if (!op && !said?.kind && !said?.text) { count('open'); return pick(); }
  const type = op === 'send' ? id : said?.kind ?? 'other';
  if (op && op !== 'send' || !kind(type)) return;
  const r = await store(ctx, { op: 'save', who: code(env, 'line ' + user), report: { src: 'line', kind: type, text: clean(said?.text, MAX), reply: '' } });
  if (!r || r.full) return notice(SAY[r ? 'full' : 'lost']);
  if (r.id) count('line');
  return thanks(r, env.SITE);
}

// 給 /status 檢查格式用的樣本
export const samples = site => [pick(), more(KINDS[2], site), thanks({ id: 'A'.repeat(10) }, site)];
